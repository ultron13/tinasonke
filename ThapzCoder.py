"""
VibeCoder — Ralph Loop Build
Enhanced with:
  ✅ Checkpoint & resume
  ✅ Syntax validation per file
  ✅ Git integration
  ✅ Token budget tracking
  ✅ Test result diffing
  ✅ Thrashing detection
  ✅ Rich dashboard
  ✅ Self-critique step
  ✅ Production readiness assessment
  ✅ Recommended follow-up phases
"""

import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, UTC
from pathlib import Path

from dotenv import load_dotenv

# ── Rich UI ───────────────────────────────────────────────────────────────────
try:
    from rich.console import Console
    from rich.live import Live
    from rich.panel import Panel
    from rich.progress import (
        BarColumn,
        Progress,
        SpinnerColumn,
        TextColumn,
        TimeElapsedColumn,
    )
    from rich.table import Table
    from rich.text import Text
    from rich import print as rprint
    from rich.markdown import Markdown

    RICH = True
except ImportError:
    RICH = False

# ── OpenAI Agents SDK ─────────────────────────────────────────────────────────
from agents import (
    Agent,
    Runner,
    OpenAIChatCompletionsModel,
    set_default_openai_client,
    set_tracing_disabled,
)
from openai import AsyncOpenAI
from openai.types.responses import ResponseTextDeltaEvent
import httpx

# =============================================================================
# ⚙️  CONFIG
# =============================================================================
MAX_FIX_ITERATIONS = 40
THRASH_WINDOW = 3
THRASH_IMPROVEMENT_MIN = 1  # minimum failed-test reduction required to avoid thrashing
TOKEN_WARN_THRESHOLD = 80_000
TOKEN_HARD_LIMIT = 1110_000
CONTEXT_SUMMARY_LEN = 1_500
CONTEXT_TAIL_SAVE = 12_000
PROJECT_DIR = Path(__file__).parent
SPEC_FILE = "SPEC.md"
CHECKPOINT_FILE = PROJECT_DIR / ".vibecoder_checkpoint.json"
BUILD_LOG_FILE = PROJECT_DIR / ".build_log.jsonl"
READINESS_FILE = PROJECT_DIR / ".production_readiness.json"
RECOMMENDED_PHASES_FILE = PROJECT_DIR / ".recommended_phases.json"
CUSTOM_PHASES_FILE = PROJECT_DIR / ".vibecoder_phases.json"
CHANGELOG_FILE = PROJECT_DIR / "CHANGELOG.md"
CHANGELOG_HEADER = "# Changelog\n\nAll notable changes are documented here.\n\n"

# ── CLI args ───────────────────────────────────────────────────────────────────
CUSTOM_PHASES_PATHS: list[Path] = []
argv = [a for a in sys.argv[1:]]
i = 0
while i < len(argv):
    if argv[i] == "--custom-phases" and i + 1 < len(argv):
        CUSTOM_PHASES_PATHS.append(Path(argv[i + 1]))
        i += 2
    else:
        i += 1
if CUSTOM_PHASES_FILE.exists():
    CUSTOM_PHASES_PATHS.append(CUSTOM_PHASES_FILE)

load_dotenv()

# =============================================================================
# 🌐  CLIENT
# =============================================================================
api_key = os.getenv("OPENAI_API_KEY")
base_url = os.getenv("OPENAI_BASE_URL")
if not api_key:
    print("[FATAL] OPENAI_API_KEY not set. Create a .env file or export the variable.")
    sys.exit(1)

client = AsyncOpenAI(
    api_key=api_key,
    base_url=base_url or None,
    timeout=httpx.Timeout(300.0, connect=30.0),
)
set_default_openai_client(client)
set_tracing_disabled(True)

spec_path = PROJECT_DIR / SPEC_FILE
if not spec_path.exists():
    print(f"[FATAL] Spec file '{SPEC_FILE}' not found in {PROJECT_DIR}")
    sys.exit(1)
SPEC = spec_path.read_text()

# =============================================================================
# 🧠  SYSTEM PROMPT
# =============================================================================
SYSTEM_PROMPT = f"""
You are an autonomous senior software engineer.
Your job: Build, test, debug, and finalize a production-ready application.

--- SPECIFICATION ---
{SPEC}
--- END SPECIFICATION ---

MANDATORY REQUIREMENTS:
- Backend + frontend must be complete
- Include authentication, validation, logging
- Include FULL test coverage (unit, integration, Playwright e2e)
- Include Docker + docker-compose
- Include CI/CD (GitHub Actions)
- Track prior changes in git history and changelog

DEVELOPMENT RULES:
- Prefer editing existing files over rewriting
- Keep code modular and clean
- Handle edge cases and errors gracefully
- If repository code already exists, analyze it first and infer what is complete versus what remains to satisfy the spec
- Resume from prior checkpoints or recent git history when available

TESTING RULE:
Assume tests are executed after every iteration.
If anything fails → FIX immediately.

OUTPUT FORMAT (STRICT):
FILE: relative/path/to/file.ext
```language
<full file content>
```

The FILE: line must immediately precede the opening code fence.
Output every file in full. Do not skip files. Do not add features beyond the spec.
"""

agent = Agent(
    name="VibeCoder",
    instructions=SYSTEM_PROMPT,
    model=OpenAIChatCompletionsModel(model="deepseek/deepseek-v3.2", openai_client=client),
)

critic_agent = Agent(
    name="VibeCoder-Critic",
    instructions=f"""You are a senior code reviewer. Review code critically for:

1. Correctness — imports resolve, no undefined references, no placeholder stubs
2. Consistency — env vars named the same everywhere, function signatures match call sites
3. Completeness — every task requirement is implemented (no TODOs, no "implement later")
4. Error handling — all edge cases handled, no silent failures
5. Security — input validation, proper auth, no secrets in code

--- SPECIFICATION ---
{SPEC}
--- END SPECIFICATION ---

If the code has issues, output corrected files using the FILE: format.
If everything looks good, reply ONLY with: LGTM
""",
    model=OpenAIChatCompletionsModel(model="deepseek/deepseek-v3.2", openai_client=client),
)

readiness_agent = Agent(
    name="VibeCoder-Readiness",
    instructions=f"""You evaluate whether a software project is ready for production.

--- SPECIFICATION ---
{SPEC}
--- END SPECIFICATION ---

Score each category 0–10, then compute an overall weighted score (0–100).

Categories to evaluate (request the user's project files if needed):
1. TEST_COVERAGE — unit + integration + e2e coverage breadth
2. SECURITY — auth, input validation, secrets handling, CSRF, SQL injection prevention
3. CODE_QUALITY — error handling, logging, modular structure, no dead code
4. DEPLOYMENT — Dockerfile, docker-compose, env config, health checks
5. CI_CD — GitHub Actions / pipeline runs lint, test, build
6. DOCUMENTATION — README, API docs, setup instructions, architecture overview
7. MONITORING — structured logging, metrics readiness, error tracking

Output a JSON block with this exact schema:
```json
{{
  "overall_score": <0-100>,
  "verdict": "<PASS|CONDITIONAL|FAIL>",
  "categories": {{
    "TEST_COVERAGE": {{"score": <0-10>, "issues": ["..."]}},
    "SECURITY": {{"score": <0-10>, "issues": ["..."]}},
    "CODE_QUALITY": {{"score": <0-10>, "issues": ["..."]}},
    "DEPLOYMENT": {{"score": <0-10>, "issues": ["..."]}},
    "CI_CD": {{"score": <0-10>, "issues": ["..."]}},
    "DOCUMENTATION": {{"score": <0-10>, "issues": ["..."]}},
    "MONITORING": {{"score": <0-10>, "issues": ["..."]}}
  }},
  "blockers": ["critical issue 1", ...],
  "recommendations": ["fix 1", ...]
}}
```

Only output the JSON block. No extra text.
""",
    model=OpenAIChatCompletionsModel(model="deepseek/deepseek-v3.2", openai_client=client),
)

phases_agent = Agent(
    name="VibeCoder-Phases",
    instructions=f"""You are a project architect. Based on a production readiness report, you recommend
targeted follow-up phases that would most improve the project's readiness for production.

--- SPECIFICATION ---
{SPEC}
--- END SPECIFICATION ---

Given a readiness report with category scores and blockers, propose 3-6 follow-up phases.
Each phase must be concrete and actionable — something that can be executed by writing code.

For each phase, output a JSON entry with this schema:
```json
{{
  "phases": [
    {{
      "id": "SHORT_ID",
      "title": "Human-readable title",
      "description": "What this phase accomplishes (2-3 sentences)",
      "effort": "small|medium|large",
      "targets": ["CATEGORY_1", "CATEGORY_2"],
      "prompt": "Detailed instructions for an AI engineer to execute this phase. Must include what files to create/modify and what standards to follow. This will be used as the prompt for code generation."
    }}
  ]
}}
```

Only output the JSON block. No extra text.
""",
    model=OpenAIChatCompletionsModel(model="deepseek/deepseek-v3.2", openai_client=client),
)

# =============================================================================
# �  TOOL INSTALLATION
# =============================================================================

def check_command_available(cmd: str) -> bool:
    """Check if a command is available on the system."""
    try:
        subprocess.run([cmd, "--version"], capture_output=True, check=True, timeout=10)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError, subprocess.TimeoutExpired):
        return False


def install_nodejs() -> bool:
    """Install Node.js and npm if not available."""
    if check_command_available("node") and check_command_available("npm"):
        if RICH:
            console.print("[green]✓ Node.js and npm are already installed[/green]")
        else:
            print("✓ Node.js and npm are already installed")
        return True

    if RICH:
        console.print("[yellow]Installing Node.js and npm...[/yellow]")
    else:
        print("Installing Node.js and npm...")

    # Try different installation methods
    install_commands = [
        # Ubuntu/Debian
        ["sudo", "apt", "update"],
        ["sudo", "apt", "install", "-y", "nodejs", "npm"],
        # macOS with Homebrew
        ["brew", "install", "node"],
        # Try nvm (Node Version Manager)
        ["curl", "-o-", "https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh", "|", "bash"],
        ["source", "~/.bashrc"],
        ["nvm", "install", "node"],
        ["nvm", "use", "node"],
    ]

    for cmd in install_commands:
        try:
            if "|" in cmd:
                # Handle piped commands
                cmd1 = cmd[:cmd.index("|")]
                cmd2 = cmd[cmd.index("|") + 1:]
                p1 = subprocess.Popen(cmd1, stdout=subprocess.PIPE)
                p2 = subprocess.Popen(cmd2, stdin=p1.stdout, shell=True)
                p1.stdout.close()
                p2.wait(timeout=60)
                if p2.returncode == 0:
                    break
            else:
                result = subprocess.run(cmd, timeout=60, capture_output=True, text=True)
                if result.returncode == 0:
                    break
        except (subprocess.TimeoutExpired, FileNotFoundError):
            continue

    # Verify installation
    if check_command_available("node") and check_command_available("npm"):
        if RICH:
            console.print("[green]✓ Node.js and npm installed successfully[/green]")
        else:
            print("✓ Node.js and npm installed successfully")
        return True
    else:
        if RICH:
            console.print("[red]✗ Failed to install Node.js and npm[/red]")
        else:
            print("✗ Failed to install Node.js and npm")
        return False


def install_typescript() -> bool:
    """Install TypeScript globally."""
    if check_command_available("tsc"):
        if RICH:
            console.print("[green]✓ TypeScript is already installed[/green]")
        else:
            print("✓ TypeScript is already installed")
        return True

    if not check_command_available("npm"):
        if RICH:
            console.print("[red]✗ npm not available, cannot install TypeScript[/red]")
        else:
            print("✗ npm not available, cannot install TypeScript")
        return False

    if RICH:
        console.print("[yellow]Installing TypeScript...[/yellow]")
    else:
        print("Installing TypeScript...")

    try:
        result = subprocess.run(["npm", "install", "-g", "typescript"], timeout=120, capture_output=True, text=True)
        if result.returncode == 0:
            if RICH:
                console.print("[green]✓ TypeScript installed successfully[/green]")
            else:
                print("✓ TypeScript installed successfully")
            return True
        else:
            if RICH:
                console.print(f"[red]✗ Failed to install TypeScript: {result.stderr}[/red]")
            else:
                print(f"✗ Failed to install TypeScript: {result.stderr}")
            return False
    except subprocess.TimeoutExpired:
        if RICH:
            console.print("[red]✗ TypeScript installation timed out[/red]")
        else:
            print("✗ TypeScript installation timed out")
        return False


def install_project_dependencies() -> bool:
    """Install project dependencies if package.json exists."""
    package_json = PROJECT_DIR / "package.json"
    if not package_json.exists():
        return True  # No dependencies to install

    if not check_command_available("npm"):
        if RICH:
            console.print("[red]✗ npm not available, cannot install dependencies[/red]")
        else:
            print("✗ npm not available, cannot install dependencies")
        return False

    if RICH:
        console.print("[yellow]Installing project dependencies...[/yellow]")
    else:
        print("Installing project dependencies...")

    try:
        result = subprocess.run(["npm", "install"], cwd=PROJECT_DIR, timeout=300, capture_output=True, text=True)
        if result.returncode == 0:
            if RICH:
                console.print("[green]✓ Project dependencies installed successfully[/green]")
            else:
                print("✓ Project dependencies installed successfully")
            return True
        else:
            if RICH:
                console.print(f"[red]✗ Failed to install dependencies: {result.stderr}[/red]")
            else:
                print(f"✗ Failed to install dependencies: {result.stderr}")
            return False
    except subprocess.TimeoutExpired:
        if RICH:
            console.print("[red]✗ Dependency installation timed out[/red]")
        else:
            print("✗ Dependency installation timed out")
        return False


def setup_development_environment() -> bool:
    """Set up the complete development environment."""
    if RICH:
        console.print("[bold blue]Setting up development environment...[/bold blue]")
    else:
        print("Setting up development environment...")

    success = True

    # Install Node.js and npm
    if not install_nodejs():
        success = False

    # Install TypeScript
    if not install_typescript():
        success = False

    # Install project dependencies
    if not install_project_dependencies():
        success = False

    if success:
        if RICH:
            console.print("[green]✓ Development environment setup complete[/green]")
        else:
            print("✓ Development environment setup complete")
    else:
        if RICH:
            console.print("[yellow]⚠ Development environment setup incomplete - some tools may not be available[/yellow]")
        else:
            print("⚠ Development environment setup incomplete - some tools may not be available")

    return success


# =============================================================================
# �🔁  LOOP TASKS
# =============================================================================
LOOP_TASKS = [
    "Review the specification and produce a detailed implementation plan. "
    "List every file you will create, what each contains, and how components interact. "
    "Include backend, frontend, database, tests, and deployment.",
    "Implement the backend using a test-driven approach. "
    "Create unit tests for all services, models, and API routes BEFORE or alongside implementation. "
    "Ensure authentication, validation, and error handling are covered. "
    "Output every file using the FILE: format.",
    "Implement the frontend (pages, components, state management, API client). "
    "Include unit/component tests (e.g., Jest/RTL or equivalent). "
    "Ensure proper loading states, error handling, and accessibility basics. "
    "Output every file using the FILE: format.",
    "Create end-to-end tests using Playwright that cover critical user flows "
    "(authentication, CRUD operations, navigation, error scenarios). "
    "Include Playwright config and scripts. "
    "Output every file using the FILE: format.",
    "Create Dockerfile, docker-compose.yml, environment configuration, and scripts "
    "for Mac, Linux, and Windows. "
    "Ensure services can run locally with one command. "
    "Output every file using the FILE: format.",
    "Create CI/CD pipeline configuration (GitHub Actions) that runs: "
    "linting, unit tests, and Playwright tests. "
    "Fail the pipeline if any test fails. "
    "Output every file using the FILE: format.",
    "Run all checks: linting, type checks, unit tests, and Playwright tests. "
    "If any test fails, fix the code and repeat until all tests pass. "
    "Ensure the app builds and runs successfully.",
    "Perform a final review. "
    "Ensure no missing files, remove dead code, improve security (input validation, auth checks), "
    "and optimize performance where needed. "
    "Output any corrected or missing files using the FILE: format.",
]

# =============================================================================
# 📊  DASHBOARD STATE
# =============================================================================
console = Console() if RICH else None

dashboard_rows: list[dict] = []


def _make_dashboard() -> Table:
    table = Table(title="VibeCoder Build Dashboard", show_lines=True, expand=True)
    table.add_column("#", style="bold cyan", width=4)
    table.add_column("Phase", style="white", ratio=3)
    table.add_column("Status", style="bold", width=10)
    table.add_column("Files", style="green", width=7)
    table.add_column("Tokens ~", style="yellow", width=10)
    table.add_column("Tests", style="magenta", width=14)
    table.add_column("Elapsed", style="dim", width=9)

    for row in dashboard_rows:
        status_val = row.get("status", "")
        status_colour = {
            "OK": "green",
            "FAIL": "red",
            "RUN": "yellow",
            "WARN": "yellow",
        }.get(status_val, "white")
        table.add_row(
            str(row.get("idx", "")),
            row.get("phase", ""),
            Text(status_val, style=status_colour),
            str(row.get("files", "-")),
            str(row.get("tokens", "-")),
            row.get("tests", "-"),
            row.get("elapsed", "-"),
        )
    return table


def _log_jsonl(entry: dict):
    with BUILD_LOG_FILE.open("a") as f:
        f.write(json.dumps({**entry, "ts": datetime.now(UTC).isoformat()}) + "\n")


# =============================================================================
# 💾  CHECKPOINT
# =============================================================================


def save_checkpoint(phase: str, loop_idx: int, context: str, test_history: list):
    data = {
        "phase": phase,
        "loop_idx": loop_idx,
        "context_tail": context[-CONTEXT_TAIL_SAVE:],
        "context_prefix": context[:CONTEXT_TAIL_SAVE],
        "test_history": test_history,
        "git_head": get_git_head(),
        "saved_at": datetime.now(UTC).isoformat(),
    }
    CHECKPOINT_FILE.write_text(json.dumps(data, indent=2))


def load_checkpoint() -> dict | None:
    if CHECKPOINT_FILE.exists():
        try:
            return json.loads(CHECKPOINT_FILE.read_text())
        except Exception:
            return None
    return None


def clear_checkpoint():
    if CHECKPOINT_FILE.exists():
        CHECKPOINT_FILE.unlink()


# =============================================================================
# 🔀  GIT INTEGRATION
# =============================================================================


def _git_run(*args: str) -> tuple[int, str]:
    try:
        result = subprocess.run(
            ["git", *args],
            cwd=PROJECT_DIR,
            capture_output=True,
            text=True,
            timeout=30,
        )
        return result.returncode, (result.stdout + result.stderr).strip()
    except FileNotFoundError:
        return -1, "git not found"
    except subprocess.TimeoutExpired:
        return -2, "git command timed out"


def ensure_changelog():
    if not CHANGELOG_FILE.exists():
        CHANGELOG_FILE.write_text(CHANGELOG_HEADER)


def get_git_head() -> str:
    code, out = _git_run("rev-parse", "HEAD")
    return out.strip() if code == 0 else ""


def get_git_commits(limit: int = 10) -> str:
    code, out = _git_run("log", f"--oneline", f"-n{limit}")
    return out.strip() if code == 0 else "git log unavailable"


def get_git_diff_summary(since: str = "HEAD~1") -> str:
    code, out = _git_run("diff", "--stat", since)
    if code != 0 or not out.strip():
        return "No recent diff summary available."
    return out.strip()


def append_changelog_entry(message: str, details: str = "") -> None:
    ensure_changelog()
    ts = datetime.now(UTC).strftime("%Y-%m-%d %H:%M:%S UTC")
    entry = f"## {ts}\n\n- {message.strip()}\n"
    if details:
        entry += f"\n{details.strip()}\n"
    entry += "\n"
    current = CHANGELOG_FILE.read_text()
    if CHANGELOG_HEADER not in current:
        current = CHANGELOG_HEADER + current
    CHANGELOG_FILE.write_text(current + entry)


def record_change_history(commit_message: str) -> None:
    details = get_git_diff_summary("HEAD~1")
    append_changelog_entry(commit_message, details)


def git_init_if_needed():
    git_dir = PROJECT_DIR / ".git"
    if not git_dir.exists():
        code, msg = _git_run("init")
        if code != 0:
            print(f"[warn] git init failed: {msg}")
            return
        gi = PROJECT_DIR / ".gitignore"
        if not gi.exists():
            gi.write_text(
                "__pycache__/\n*.pyc\nnode_modules/\n.env\n.vibecoder_checkpoint.json\n"
            )
        _git_run("add", ".gitignore")
        _git_run("commit", "-m", "chore: init repo", "--allow-empty", "--no-gpg-sign")
    ensure_changelog()


def git_commit(message: str) -> tuple[bool, str]:
    code1, _ = _git_run("add", "-A")
    if code1 not in (0, -1):
        return False, "git add failed"
    code2, out = _git_run("commit", "-m", message, "--allow-empty", "--no-gpg-sign")
    if code2 == 0:
        commit_hash = get_git_head()
        if commit_hash:
            record_change_history(f"{commit_hash}: {message}")
        return True, out
    # code 1 = nothing to commit, which is fine
    if code2 == 1 and "nothing to commit" in out:
        return True, "nothing to commit"
    return code2 == 0, out


# =============================================================================
# 🔬  SYNTAX VALIDATION
# =============================================================================

SYNTAX_VALIDATORS: dict[str, list[str]] = {
    ".py": ["python", "-m", "py_compile", "{file}"],
    ".ts": ["tsc", "--noEmit", "--allowJs", "{file}"],
    ".tsx": ["tsc", "--noEmit", "--allowJs", "{file}"],
    ".js": ["node", "--check", "{file}"],
    ".jsx": ["node", "--check", "{file}"],
}


def validate_syntax(file_path: Path) -> tuple[bool, str]:
    cmd_template = SYNTAX_VALIDATORS.get(file_path.suffix)
    if not cmd_template:
        return True, "no validator"
    
    # Set working directory for files in server/
    cwd = None
    file_arg = str(file_path)
    if "server" in str(file_path):
        cwd = Path("server")
        # Make file path relative to server directory
        try:
            file_arg = str(file_path.relative_to(cwd))
        except ValueError:
            # If not relative, keep absolute
            pass
    
    cmd = [part.replace("{file}", file_arg) for part in cmd_template]
    
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=15, cwd=cwd)
        if result.returncode == 0:
            return True, "ok"
        return False, (result.stdout + result.stderr).strip()[:300]
    except FileNotFoundError:
        # Try to install missing tools
        tool_name = cmd[0]
        if tool_name == "tsc":
            if install_typescript():
                # Retry validation after installation
                try:
                    result = subprocess.run(cmd, capture_output=True, text=True, timeout=15, cwd=cwd)
                    if result.returncode == 0:
                        return True, "ok"
                    return False, (result.stdout + result.stderr).strip()[:300]
                except (FileNotFoundError, subprocess.TimeoutExpired):
                    pass
        elif tool_name in ["node", "npm"]:
            if install_nodejs():
                # Retry validation after installation
                try:
                    result = subprocess.run(cmd, capture_output=True, text=True, timeout=15, cwd=cwd)
                    if result.returncode == 0:
                        return True, "ok"
                    return False, (result.stdout + result.stderr).strip()[:300]
                except (FileNotFoundError, subprocess.TimeoutExpired):
                    pass
        return True, f"validator not installed -- skipped ({tool_name})"
    except subprocess.TimeoutExpired:
        return False, "syntax check timed out"


# =============================================================================
# 🧪  TEST RUNNER + DIFFING
# =============================================================================


def parse_test_counts(output: str) -> dict[str, int]:
    """Extract pass/fail/skip counts. Avoids double-counting pytest + jest."""
    counts = {"passed": 0, "failed": 0, "skipped": 0}

    # pytest style: "3 passed, 1 failed, 2 warnings"
    pytest_pass = re.search(r"(\d+) passed", output)
    pytest_fail = re.search(r"(\d+) failed", output)
    pytest_skip = re.search(r"(\d+) skipped", output)

    # jest style: "Tests: 2 failed, 5 passed, 1 skipped"
    jest_summary = re.search(
        r"Tests:\s*(?:\d+\s+failed[,\s]*)?(?:\d+\s+passed[,\s]*)?(?:\d+\s+skipped)?",
        output,
        re.IGNORECASE,
    )
    jest_pass = (
        re.search(r"Tests:.*?(\d+)\s+passed", output, re.IGNORECASE)
        if jest_summary
        else None
    )
    jest_fail = (
        re.search(r"Tests:.*?(\d+)\s+failed", output, re.IGNORECASE)
        if jest_summary
        else None
    )
    jest_skip = (
        re.search(r"Tests:.*?(\d+)\s+skipped", output, re.IGNORECASE)
        if jest_summary
        else None
    )

    # Prefer jest-style matches when present (they're more specific to the test summary line)
    if jest_summary:
        if jest_pass:
            counts["passed"] = int(jest_pass.group(1))
        if jest_fail:
            counts["failed"] = int(jest_fail.group(1))
        if jest_skip:
            counts["skipped"] = int(jest_skip.group(1))
    else:
        if pytest_pass:
            counts["passed"] = int(pytest_pass.group(1))
        if pytest_fail:
            counts["failed"] = int(pytest_fail.group(1))
        if pytest_skip:
            counts["skipped"] = int(pytest_skip.group(1))

    return counts


def diff_test_results(prev: dict | None, curr: dict) -> str:
    if not prev:
        return (
            f"passed={curr['passed']} failed={curr['failed']} skipped={curr['skipped']}"
        )
    delta_pass = curr["passed"] - prev["passed"]
    delta_fail = curr["failed"] - prev["failed"]
    sign_p = "+" if delta_pass >= 0 else ""
    sign_f = "+" if delta_fail >= 0 else ""
    return (
        f"passed={curr['passed']}({sign_p}{delta_pass}) "
        f"failed={curr['failed']}({sign_f}{delta_fail})"
    )


def run_tests() -> tuple[bool, str, dict]:
    test_commands = [
        (["pytest", "--tb=short", "-q"], False),
        (["npm", "test", "--", "--watchAll=false", "--passWithNoTests"], False),
        (["npx", "playwright", "test", "--reporter=line"], False),
    ]

    all_passed = True
    aggregate: dict[str, int] = {"passed": 0, "failed": 0, "skipped": 0}
    results = []

    for cmd, optional in test_commands:
        runner_name = cmd[0]
        try:
            result = subprocess.run(
                cmd, cwd=PROJECT_DIR, capture_output=True, text=True, timeout=120
            )
            output = result.stdout + result.stderr
            passed = result.returncode == 0
            
            # Special handling for npm test - try to install dependencies if it fails
            if not passed and runner_name == "npm" and "jest: not found" in output:
                if RICH:
                    console.print("[yellow]Jest not found, installing dependencies...[/yellow]")
                else:
                    print("Jest not found, installing dependencies...")
                if install_project_dependencies():
                    # Retry npm test after installing dependencies
                    try:
                        result = subprocess.run(
                            cmd, cwd=PROJECT_DIR, capture_output=True, text=True, timeout=120
                        )
                        output = result.stdout + result.stderr
                        passed = result.returncode == 0
                    except (subprocess.TimeoutExpired, FileNotFoundError):
                        passed = False
            
            if not passed:
                all_passed = False
            counts = parse_test_counts(output)
            for k in aggregate:
                aggregate[k] += counts[k]
            results.append(
                f"[{runner_name}] {'PASS' if passed else 'FAIL'}\n{output.strip()[-2000:]}"
            )
        except FileNotFoundError:
            if not optional:
                # Try to install missing tools
                if runner_name == "npm":
                    if install_nodejs():
                        # Retry after installation
                        try:
                            result = subprocess.run(
                                cmd, cwd=PROJECT_DIR, capture_output=True, text=True, timeout=120
                            )
                            output = result.stdout + result.stderr
                            passed = result.returncode == 0
                            if not passed:
                                all_passed = False
                            counts = parse_test_counts(output)
                            for k in aggregate:
                                aggregate[k] += counts[k]
                            results.append(
                                f"[{runner_name}] {'PASS' if passed else 'FAIL'}\n{output.strip()[-2000:]}"
                            )
                            continue
                        except (subprocess.TimeoutExpired, FileNotFoundError):
                            pass
                results.append(f"[{runner_name}] SKIPPED (not installed)")
        except subprocess.TimeoutExpired:
            all_passed = False
            results.append(f"[{runner_name}] TIMEOUT after 120s")

    return all_passed, "\n\n".join(results), aggregate


# =============================================================================
# 🔁  THRASH DETECTION
# =============================================================================


def is_thrashing(test_history: list[dict], window: int = THRASH_WINDOW) -> bool:
    """Return True if failed-test count hasn't improved over the last `window` iterations."""
    if len(test_history) < window:
        return False
    recent = test_history[-window:]
    fail_counts = [r.get("failed", 0) for r in recent]

    first, last = fail_counts[0], fail_counts[-1]
    improvement = first - last

    if improvement >= THRASH_IMPROVEMENT_MIN:
        return False

    # Check if failed count is oscillating without net improvement
    if improvement <= 0:
        return True

    return False


# =============================================================================
# 📐  TOKEN BUDGET
# =============================================================================


def estimate_tokens(text: str) -> int:
    return len(text) // 4


def compress_context(context: str) -> str:
    blocks = re.split(r"\n\n\[(?:Loop|Fix iteration) \d+\]", context)
    compressed = []
    for block in blocks:
        if len(block) > CONTEXT_SUMMARY_LEN:
            compressed.append(block[-CONTEXT_SUMMARY_LEN:])
        else:
            compressed.append(block)
    result = "\n\n[...compressed...]\n\n".join(compressed)
    before = estimate_tokens(context)
    after = estimate_tokens(result)
    if RICH:
        console.print(
            f"[yellow]Context compressed: {before:,} -> {after:,} tokens[/yellow]"
        )
    else:
        print(f"[warn] Context compressed: {before:,} -> {after:,} tokens")
    return result


def maybe_compress(context: str) -> str:
    tokens = estimate_tokens(context)
    if tokens > TOKEN_HARD_LIMIT:
        return compress_context(context)
    if tokens > TOKEN_WARN_THRESHOLD:
        msg = f"Context nearing limit: ~{tokens:,} tokens"
        console.print(f"[yellow]{msg}[/yellow]") if RICH else print(msg)
    return context


# =============================================================================
# 📁  FILE PARSING + WRITING
# =============================================================================

_FILE_RE = re.compile(r"FILE:\s*([^\n]+)\n```[^\n]*\n(.*?\n)```", re.DOTALL)


def file_hash(path: Path) -> str:
    if not path.exists():
        return ""
    return hashlib.md5(path.read_bytes()).hexdigest()


def write_files(output: str) -> tuple[int, list[str]]:
    count = 0
    syntax_errors = []

    for match in _FILE_RE.finditer(output):
        rel_path = match.group(1).strip()
        content = match.group(2)
        dest = PROJECT_DIR / rel_path

        new_hash = hashlib.md5(content.encode()).hexdigest()
        if file_hash(dest) == new_hash:
            continue

        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(content)
        count += 1

        if RICH:
            console.print(f"  [green]*[/green] {rel_path}")
        else:
            print(f"  [wrote] {rel_path}")

        ok, msg = validate_syntax(dest)
        if not ok:
            err = f"SYNTAX ERROR in {rel_path}: {msg}"
            syntax_errors.append(err)
            if RICH:
                console.print(f"  [red]! {err}[/red]")
            else:
                print(f"  [syntax error] {err}")

    return count, syntax_errors


def collect_project_files() -> dict[str, str]:
    """Return a dict of relative_path -> content for all project source files."""
    files: dict[str, str] = {}
    skip_dirs = {
        ".git",
        "__pycache__",
        "node_modules",
        ".venv",
        "venv",
        "dist",
        "build",
    }
    skip_ext = {".pyc", ".log", ".lock"}
    skip_files = {
        ".vibecoder_checkpoint.json",
        ".build_log.jsonl",
        ".production_readiness.json",
        ".recommended_phases.json",
        ".vibecoder_phases.json",
    }

    for root, dirs, names in os.walk(PROJECT_DIR):
        dirs[:] = [d for d in dirs if d not in skip_dirs]
        for name in names:
            if name in skip_files:
                continue
            ext = Path(name).suffix
            if ext in skip_ext:
                continue
            full = Path(root) / name
            try:
                rel = full.relative_to(PROJECT_DIR)
                files[str(rel)] = full.read_text()
            except Exception:
                pass
    return files


def summarize_existing_project() -> str:
    files = collect_project_files()
    if not files:
        return "Repository has no source files yet."

    ext_counts: dict[str, int] = {}
    test_files: list[str] = []
    matchers = re.compile(r"(test|spec|__tests__)", re.I)
    for rel in files:
        ext = Path(rel).suffix.lower()
        ext_counts[ext] = ext_counts.get(ext, 0) + 1
        if matchers.search(rel):
            test_files.append(rel)

    counts = ", ".join(
        f"{k or 'no_ext'}={v}" for k, v in sorted(ext_counts.items(), key=lambda x: -x[1])
    )
    git_status_code, git_status = _git_run("status", "--short")
    git_branch_code, git_branch = _git_run("rev-parse", "--abbrev-ref", "HEAD")
    git_head = get_git_head()
    recent_commits = get_git_commits(5)

    summary = [
        "Repository state summary:",
        f"- Total source files: {len(files)}",
        f"- File types: {counts}",
        f"- Test files: {len(test_files)}",
    ]
    if test_files:
        summary.append(f"- Example tests: {', '.join(test_files[:5])}")
    if git_status_code == 0 and git_status.strip():
        summary.append(f"- Git status: {git_status.replace(chr(10), '; ')}")
    summary.append(f"- Git branch: {git_branch.strip() if git_branch_code == 0 else 'unknown'}")
    summary.append(f"- Git head: {git_head}")
    summary.append("- Recent commits:")
    summary.extend([f"  - {line}" for line in recent_commits.splitlines()[:5] if line.strip()])
    return "\n".join(summary)


# =============================================================================
# 🏭  PRODUCTION READINESS ASSESSMENT
# =============================================================================

PROD_READINESS_WEIGHTS = {
    "TEST_COVERAGE": 0.20,
    "SECURITY": 0.20,
    "CODE_QUALITY": 0.15,
    "DEPLOYMENT": 0.15,
    "CI_CD": 0.10,
    "DOCUMENTATION": 0.10,
    "MONITORING": 0.10,
}

Verifier = tuple[str, str, bool]


def assess_production_readiness_local() -> dict:
    """Run local heuristics to gauge production readiness before calling the LLM."""
    issues: list[str] = []
    recommendations: list[str] = []
    categories: dict = {}
    files = collect_project_files()

    # ── TEST_COVERAGE ──────────────────────────────────────────────────────
    test_score = 0
    test_issues: list[str] = []
    test_files = [p for p in files if "test" in p.lower() or "spec" in p.lower()]
    conftest = [p for p in files if "conftest" in p.lower()]
    if test_files:
        test_score = min(10, len(test_files))
        if len(test_files) < 3:
            test_issues.append(f"Only {len(test_files)} test files found")
    else:
        test_issues.append("No test files detected")
    if not conftest:
        test_issues.append("No conftest.py -- fixtures may be missing")
    categories["TEST_COVERAGE"] = {"score": test_score, "issues": test_issues}

    # ── SECURITY ───────────────────────────────────────────────────────────
    sec_score = 5
    sec_issues: list[str] = []
    all_src = "\n".join(files.values())
    if (
        "bcrypt" in all_src
        or "hashlib" in all_src
        or "argon2" in all_src
        or "passlib" in all_src
    ):
        sec_score += 2
    else:
        sec_issues.append("No password hashing library detected")
    if (
        "jwt" in all_src.lower()
        or "oauth" in all_src.lower()
        or "session" in all_src.lower()
    ):
        sec_score += 2
    else:
        sec_issues.append("No auth mechanism detected")
    if ".env" in files:
        sec_score += 1
    else:
        sec_issues.append("No .env file found for secrets management")
    if (
        "validator" in all_src
        or "pydantic" in all_src
        or "marshmallow" in all_src
        or "sanitiz" in all_src
    ):
        sec_score += 1
    else:
        sec_issues.append("No input validation library detected")
    if "{{" in all_src or "csrf" in all_src.lower():
        sec_score += 1
    categories["SECURITY"] = {"score": min(10, sec_score), "issues": sec_issues}

    # ── CODE_QUALITY ───────────────────────────────────────────────────────
    cq_score = 5
    cq_issues: list[str] = []
    if "logging" in all_src or "loguru" in all_src:
        cq_score += 2
    else:
        cq_issues.append("No structured logging detected")
    if "try" in all_src and "except" in all_src:
        cq_score += 2
    else:
        cq_issues.append("No try/except error handling detected")
    if "TODO" in all_src or "FIXME" in all_src or "XXX" in all_src:
        cq_issues.append("Found TODO/FIXME markers in code")
    if "pass" in all_src.split("\n"):
        cq_issues.append("Found stub 'pass' statements")
    categories["CODE_QUALITY"] = {"score": min(10, cq_score), "issues": cq_issues}

    # ── DEPLOYMENT ─────────────────────────────────────────────────────────
    dep_score = 0
    dep_issues: list[str] = []
    if "Dockerfile" in files:
        dep_score += 3
    else:
        dep_issues.append("No Dockerfile found")
    if "docker-compose.yml" in files or "docker-compose.yaml" in files:
        dep_score += 3
    else:
        dep_issues.append("No docker-compose.yml found")
    if any(".env" in p for p in files):
        dep_score += 2
    else:
        dep_issues.append("No environment config found")
    if "health" in all_src.lower() or "healthcheck" in all_src.lower():
        dep_score += 2
    else:
        dep_issues.append("No health check endpoint detected")
    categories["DEPLOYMENT"] = {"score": min(10, dep_score), "issues": dep_issues}

    # ── CI_CD ──────────────────────────────────────────────────────────────
    cicd_score = 0
    cicd_issues: list[str] = []
    gh_actions = [p for p in files if ".github/" in p and ".yml" in p]
    if gh_actions:
        cicd_score += 5
    else:
        cicd_issues.append("No GitHub Actions workflow found")
    if any("lint" in files[p].lower() for p in gh_actions):
        cicd_score += 2
    else:
        cicd_issues.append("No lint step in CI")
    if any("test" in files[p].lower() for p in gh_actions):
        cicd_score += 3
    else:
        cicd_issues.append("No test step in CI")
    categories["CI_CD"] = {"score": min(10, cicd_score), "issues": cicd_issues}

    # ── DOCUMENTATION ──────────────────────────────────────────────────────
    doc_score = 0
    doc_issues: list[str] = []
    if "README.md" in files or "README" in files:
        doc_score += 4
    else:
        doc_issues.append("No README found")
    if any("docs/" in p or "docs/" in p for p in files):
        doc_score += 3
    else:
        doc_issues.append("No docs/ directory found")
    if any("api" in p.lower() for p in files if p.endswith((".md", ".rst", ".txt"))):
        doc_score += 3
    categories["DOCUMENTATION"] = {"score": min(10, doc_score), "issues": doc_issues}

    # ── MONITORING ─────────────────────────────────────────────────────────
    mon_score = 0
    mon_issues: list[str] = []
    has_logging = "logging" in all_src or "loguru" in all_src
    if has_logging:
        mon_score += 4
    else:
        mon_issues.append("No logging configured")
    if (
        "metrics" in all_src.lower()
        or "prometheus" in all_src.lower()
        or "statsd" in all_src.lower()
    ):
        mon_score += 3
    else:
        mon_issues.append("No metrics framework detected")
    if (
        "otel" in all_src.lower()
        or "opentelemetry" in all_src.lower()
        or "sentry" in all_src.lower()
    ):
        mon_score += 3
    else:
        mon_issues.append("No error tracking/APM detected")
    categories["MONITORING"] = {"score": min(10, mon_score), "issues": mon_issues}

    # ── Compute weighted score ─────────────────────────────────────────────
    overall = 0.0
    for cat, weight in PROD_READINESS_WEIGHTS.items():
        overall += categories[cat]["score"] * weight
    overall_score = round(overall * 10)

    if overall_score >= 80:
        verdict = "PASS"
    elif overall_score >= 50:
        verdict = "CONDITIONAL"
    else:
        verdict = "FAIL"

    blockers = []
    for cat, data in categories.items():
        if data["score"] <= 3 and PROD_READINESS_WEIGHTS[cat] >= 0.15:
            blockers.append(f"{cat} score is {data['score']}/10")

    return {
        "overall_score": overall_score,
        "verdict": verdict,
        "categories": categories,
        "blockers": blockers,
        "recommendations": [],
        "_source": "local_heuristic",
    }


async def assess_production_readiness_llm() -> dict:
    """Use the LLM to do a deeper production readiness assessment."""
    files = collect_project_files()
    file_list = "\n".join(f"- {p} ({len(c)} bytes)" for p, c in sorted(files.items()))
    sample_files = dict(sorted(files.items())[:15])

    prompt = (
        "Evaluate the production readiness of this project.\n\n"
        f"**Project files ({len(files)} total):**\n{file_list}\n\n"
        "**Key file contents:**\n"
    )
    for name, content in sample_files.items():
        prompt += f"\n--- {name} ---\n{content[:2000]}\n"

    stream = Runner.run_streamed(readiness_agent, prompt)
    collected: list[str] = []
    async for event in stream.stream_events():
        if event.type == "raw_response_event" and isinstance(
            event.data, ResponseTextDeltaEvent
        ):
            if event.data.delta:
                collected.append(event.data.delta)

    text = "".join(collected).strip()
    json_match = re.search(r"```json\s*(\{.*?\})\s*```", text, re.DOTALL)
    if json_match:
        text = json_match.group(1)
    try:
        result = json.loads(text)
        result["_source"] = "llm"
        return result
    except json.JSONDecodeError:
        return {
            "overall_score": 0,
            "verdict": "FAIL",
            "categories": {},
            "blockers": ["LLM assessment returned unparseable JSON"],
            "recommendations": ["Check LLM output and retry"],
            "_source": "llm_error",
            "_raw": text[:2000],
        }


async def assess_production_readiness() -> dict:
    """Run local + LLM assessment and merge results."""
    local = assess_production_readiness_local()
    llm = await assess_production_readiness_llm()

    merged = {
        "overall_score": max(local["overall_score"], llm.get("overall_score", 0)),
        "verdict": "PASS"
        if (local["verdict"] == "PASS" and llm.get("verdict") == "PASS")
        else "CONDITIONAL"
        if ("PASS" in (local["verdict"], llm.get("verdict")))
        else "FAIL",
        "local_assessment": local,
        "llm_assessment": llm,
        "categories": local["categories"],
        "blockers": list(set(local["blockers"] + llm.get("blockers", []))),
        "recommendations": list(
            set(local["recommendations"] + llm.get("recommendations", []))
        ),
    }

    # Use LLM categories when available (they're more nuanced)
    if llm.get("categories"):
        merged["categories"] = llm["categories"]

    READINESS_FILE.write_text(json.dumps(merged, indent=2))
    return merged


def display_readiness_dashboard(result: dict):
    """Print a production readiness report to the console."""
    if RICH:
        verdict_colour = {
            "PASS": "green",
            "CONDITIONAL": "yellow",
            "FAIL": "red",
        }.get(result["verdict"], "white")

        panel = Panel.fit(
            f"[bold]Production Readiness Report[/bold]\n\n"
            f"Overall Score: [bold]{result['overall_score']}/100[/bold]\n"
            f"Verdict: [{verdict_colour}]{result['verdict']}[/{verdict_colour}]",
            border_style=verdict_colour,
        )
        console.print(panel)

        cat_table = Table(title="Category Breakdown", show_lines=True, expand=True)
        cat_table.add_column("Category", style="cyan", width=18)
        cat_table.add_column("Score", style="bold", width=8)
        cat_table.add_column("Issues", style="yellow")
        for cat, data in result.get("categories", {}).items():
            score = data.get("score", "?")
            score_str = f"{score}/10"
            issues = data.get("issues", [])
            issues_str = "; ".join(issues[:3]) if issues else "None"
            cat_table.add_row(cat, score_str, issues_str)
        console.print(cat_table)

        if result.get("blockers"):
            bpanel = Panel(
                "\n".join(f"- {b}" for b in result["blockers"]),
                title="Blockers",
                border_style="red",
            )
            console.print(bpanel)

        if result.get("recommendations"):
            rpanel = Panel(
                "\n".join(f"- {r}" for r in result["recommendations"]),
                title="Recommendations",
                border_style="blue",
            )
            console.print(rpanel)
    else:
        print(f"\n{'=' * 60}")
        print(
            f"PRODUCTION READINESS: {result['overall_score']}/100 — {result['verdict']}"
        )
        print(f"{'=' * 60}")
        for cat, data in result.get("categories", {}).items():
            issues = "; ".join(data.get("issues", []))
            print(f"  {cat:20s}  {data.get('score', '?')}/10  {issues}")
        if result.get("blockers"):
            print(f"\n  BLOCKERS:")
            for b in result["blockers"]:
                print(f"    - {b}")
        if result.get("recommendations"):
            print(f"\n  RECOMMENDATIONS:")
            for r in result["recommendations"]:
                print(f"    - {r}")


# =============================================================================
# 🔮  RECOMMENDED FOLLOW-UP PHASES
# =============================================================================

INBUILT_PHASES: list[dict] = [
    {
        "id": "SECURITY_HARDENING",
        "title": "Security Hardening",
        "description": "Hardens the application against OWASP Top 10 vulnerabilities including rate limiting, CSRF tokens, SQL injection prevention, input sanitization, and proper CORS configuration.",
        "effort": "medium",
        "targets": ["SECURITY"],
        "prompt": (
            "Audit the entire codebase for security vulnerabilities and fix them:\n"
            "1. Add rate limiting to all API routes (use flask-limiter / express-rate-limit or equivalent)\n"
            "2. Add CSRF protection tokens to all state-changing forms\n"
            "3. Ensure all database queries use parameterized statements (no raw string interpolation)\n"
            "4. Add input sanitization/validation on every user-facing input\n"
            "5. Configure strict CORS headers\n"
            "6. Add security headers (X-Content-Type-Options, X-Frame-Options, CSP)\n"
            "7. Ensure passwords are hashed with bcrypt/argon2 (not MD5/SHA1)\n"
            "8. Add proper session management with secure, httpOnly cookies\n"
            "9. Add tests verifying each security fix\n"
            "Output every changed or new file using the FILE: format."
        ),
    },
    {
        "id": "PERFORMANCE_OPTIMIZATION",
        "title": "Performance Optimization",
        "description": "Optimizes application performance with caching, database indexing, lazy loading, bundle compression, and query optimization.",
        "effort": "medium",
        "targets": ["CODE_QUALITY"],
        "prompt": (
            "Audit the application for performance bottlenecks and fix them:\n"
            "1. Add response caching (Redis in-memory cache or equivalent) for frequently accessed data\n"
            "2. Add database indexes on all foreign keys and frequently queried columns\n"
            "3. Implement pagination on all list endpoints (default page size 20)\n"
            "4. Add N+1 query detection and fix any occurrences with eager loading\n"
            "5. Enable gzip/brotli compression on the web server\n"
            "6. Implement lazy loading for frontend components and images\n"
            "7. Add database connection pooling\n"
            "8. Bundle and minify frontend assets\n"
            "9. Add tests verifying performance improvements\n"
            "Output every changed or new file using the FILE: format."
        ),
    },
    {
        "id": "MONITORING_OBSERVABILITY",
        "title": "Monitoring & Observability",
        "description": "Adds structured logging, metrics collection, health checks, and error tracking for production observability.",
        "effort": "medium",
        "targets": ["MONITORING"],
        "prompt": (
            "Add comprehensive monitoring and observability:\n"
            "1. Add structured JSON logging (loguru / winston / structured-log) to all services\n"
            "2. Add a /health endpoint returning service status, DB connectivity, and uptime\n"
            "3. Add a /metrics endpoint exposing Prometheus metrics (request count, latency, error rate)\n"
            "4. Integrate Sentry or equivalent error tracking\n"
            "5. Add request ID propagation through all services (correlation IDs)\n"
            "6. Add client-side performance monitoring (Web Vitals)\n"
            "7. Create dashboards in code (Grafana JSON model or equivalent)\n"
            "8. Add alerts configuration for P99 latency > 500ms and error rate > 1%\n"
            "9. Add tests for health check and metrics endpoints\n"
            "Output every changed or new file using the FILE: format."
        ),
    },
    {
        "id": "LOAD_TESTING",
        "title": "Load & Stress Testing",
        "description": "Creates load testing scripts (k6/locust) and performance benchmarks to verify the application can handle production traffic.",
        "effort": "large",
        "targets": ["TEST_COVERAGE", "DEPLOYMENT"],
        "prompt": (
            "Create comprehensive load and stress tests:\n"
            "1. Create k6 or locust load test scripts for all critical user flows\n"
            "2. Test with 100, 500, and 1000 concurrent users\n"
            "3. Measure P50, P95, P99 latency for each endpoint\n"
            "4. Test database connection pool limits under load\n"
            "5. Add soak testing (30 min sustained load)\n"
            "6. Generate an HTML performance report\n"
            "7. Add a CI step that fails if P99 > 500ms or error rate > 1%\n"
            "8. Document performance characteristics in README\n"
            "Output every file using the FILE: format."
        ),
    },
    {
        "id": "DOCUMENTATION_GENERATION",
        "title": "Documentation Generation",
        "description": "Generates comprehensive API docs, architecture docs, deployment guide, and onboarding documentation.",
        "effort": "small",
        "targets": ["DOCUMENTATION"],
        "prompt": (
            "Create comprehensive project documentation:\n"
            "1. Generate OpenAPI/Swagger spec for all API endpoints\n"
            "2. Write an architecture overview (README.md) covering component interactions\n"
            "3. Write a deployment guide covering Docker, env vars, and production setup\n"
            "4. Write a developer onboarding guide (how to run locally, test, contribute)\n"
            "5. Document all environment variables with descriptions and defaults\n"
            "6. Add inline code documentation to all public functions\n"
            "7. Create a troubleshooting FAQ\n"
            "8. Add a CHANGELOG.md\n"
            "Output every file using the FILE: format."
        ),
    },
    {
        "id": "CI_CD_ENHANCEMENT",
        "title": "CI/CD Pipeline Enhancement",
        "description": "Extends the CI/CD pipeline with security scanning, container image building, staging deployment, and automated rollback.",
        "effort": "medium",
        "targets": ["CI_CD"],
        "prompt": (
            "Enhance the CI/CD pipeline:\n"
            "1. Add security scanning step (trivy/snyk/npm audit) to CI\n"
            "2. Add container image building and pushing to a registry\n"
            "3. Add automated deployment to a staging environment\n"
            "4. Add smoke tests that run after deployment\n"
            "5. Add rollback mechanism on test failure\n"
            "6. Add dependency caching to speed up CI runs\n"
            "7. Add a Slack/email notification on pipeline failure\n"
            "8. Add code coverage reporting (Codecov/Coveralls)\n"
            "9. Add a deployment status badge to README\n"
            "Output every file using the FILE: format."
        ),
    },
    {
        "id": "DEPENDENCY_AUDIT",
        "title": "Dependency Audit & Update",
        "description": "Audits all project dependencies for known vulnerabilities, updates outdated packages, and locks versions for reproducible builds.",
        "effort": "small",
        "targets": ["SECURITY", "DEPLOYMENT"],
        "prompt": (
            "Audit and update all project dependencies:\n"
            "1. Run pip-audit / npm audit / cargo audit to identify vulnerable packages\n"
            "2. Update all outdated dependencies to latest compatible versions\n"
            "3. Lock all dependency versions for reproducible builds\n"
            "4. Remove any unused dependencies\n"
            "5. Add a CI step that fails on dependency vulnerabilities\n"
            "6. Add dependabot / renovate configuration for automated PRs\n"
            "7. Create a dependency update policy document\n"
            "Output every file using the FILE: format."
        ),
    },
    {
        "id": "DATABASE_MIGRATIONS",
        "title": "Database Migration & Backup Strategy",
        "description": "Adds database migration tooling, backup automation, and disaster recovery procedures.",
        "effort": "medium",
        "targets": ["DEPLOYMENT"],
        "prompt": (
            "Add database migration and backup infrastructure:\n"
            "1. Add a migration framework (Alembic / Prisma Migrate / Knex)\n"
            "2. Create an initial migration from the current schema\n"
            "3. Add automated daily backup scripts\n"
            "4. Add point-in-time recovery capability\n"
            "5. Add database seeding scripts for development\n"
            "6. Add database health checks to the /health endpoint\n"
            "7. Document the backup and restore procedure\n"
            "8. Add tests for migrations (up and down)\n"
            "Output every file using the FILE: format."
        ),
    },
    {
        "id": "ERROR_HANDLING_REFINEMENT",
        "title": "Error Handling & Resilience",
        "description": "Adds comprehensive error handling, graceful degradation, retry logic with backoff, and circuit breakers.",
        "effort": "small",
        "targets": ["CODE_QUALITY"],
        "prompt": (
            "Audit and improve error handling across the entire application:\n"
            "1. Add try/except blocks around all external service calls\n"
            "2. Add retry logic with exponential backoff for all network calls\n"
            "3. Add circuit breaker pattern for external API calls\n"
            "4. Add global error handlers for uncaught exceptions\n"
            "5. Ensure all API errors return consistent JSON error responses\n"
            "6. Add user-friendly error messages for all frontend error states\n"
            "7. Add error boundary components in the frontend\n"
            "8. Log all errors with stack traces and context\n"
            "9. Add tests for error scenarios\n"
            "Output every file using the FILE: format."
        ),
    },
]


async def generate_recommended_phases_llm(readiness: dict) -> list[dict]:
    """Use LLM to suggest targeted follow-up phases based on readiness gaps."""
    low_categories = [
        f"{cat} ({data.get('score', 0)}/10)"
        for cat, data in readiness.get("categories", {}).items()
        if data.get("score", 0) < 6
    ]
    prompt = (
        "Production Readiness Report:\n"
        f"Score: {readiness.get('overall_score', 0)}/100\n"
        f"Verdict: {readiness.get('verdict', '?')}\n"
        f"Weak categories: {', '.join(low_categories) or 'none'}\n"
        f"Blockers: {readiness.get('blockers', [])}\n"
        f"Recommendations: {readiness.get('recommendations', [])}\n\n"
        "Based on these gaps, recommend 3-6 follow-up phases that would most "
        "improve production readiness. Output the JSON schema specified in your instructions."
    )
    stream = Runner.run_streamed(phases_agent, prompt)
    collected: list[str] = []
    async for event in stream.stream_events():
        if event.type == "raw_response_event" and isinstance(
            event.data, ResponseTextDeltaEvent
        ):
            if event.data.delta:
                collected.append(event.data.delta)
    text = "".join(collected).strip()
    json_match = re.search(r"```json\s*(\{.*?\})\s*```", text, re.DOTALL)
    if json_match:
        text = json_match.group(1)
    try:
        result = json.loads(text)
        return result.get("phases", [])
    except (json.JSONDecodeError, KeyError):
        return []


def generate_inbuilt_phases(readiness: dict) -> list[dict]:
    """Match inbuilt phases to readiness gaps."""
    gaps = {
        cat: data.get("score", 10)
        for cat, data in readiness.get("categories", {}).items()
    }
    matched: list[dict] = []
    used_prompts: set[str] = set()

    for phase in INBUILT_PHASES:
        avg_gap = 10
        for target in phase["targets"]:
            if target in gaps:
                cat_score = gaps.get(target, 10)
                avg_gap = min(avg_gap, cat_score)
        relevance = (10 - avg_gap) / 10  # 1.0 = most needed
        if relevance > 0.3 and phase["prompt"] not in used_prompts:
            matched.append({**phase, "_relevance": round(relevance, 2)})
            used_prompts.add(phase["prompt"])

    matched.sort(key=lambda p: p["_relevance"], reverse=True)
    return matched[:6]


def load_custom_phases() -> list[dict]:
    """Load user-defined custom phases from configured file paths."""
    custom: list[dict] = []
    for cf in CUSTOM_PHASES_PATHS:
        if cf.exists():
            try:
                data = json.loads(cf.read_text())
                if isinstance(data, list):
                    for p in data:
                        if isinstance(p, dict) and p.get("id") and p.get("prompt"):
                            p["_source"] = "custom"
                            p["_relevance"] = p.get("_relevance", 0.9)
                            custom.append(p)
                else:
                    print(
                        f"  [warn] Custom phases file '{cf}' must contain a JSON array"
                    )
            except (json.JSONDecodeError, OSError) as e:
                print(f"  [warn] Failed to load custom phases from '{cf}': {e}")
        else:
            print(f"  [warn] Custom phases file '{cf}' not found")
    return custom


async def gather_recommended_phases(readiness: dict) -> list[dict]:
    """Gather inbuilt, custom, and LLM-generated phases, deduplicate, rank."""
    inbuilt = generate_inbuilt_phases(readiness)
    custom = load_custom_phases()
    llm_phases = await generate_recommended_phases_llm(readiness)

    if custom:
        if RICH:
            console.print(
                f"[bold cyan]Loaded {len(custom)} custom phase(s) from user config[/bold cyan]"
            )
        else:
            print(f"[info] Loaded {len(custom)} custom phase(s)")

    seen_ids: set[str] = {p["id"] for p in inbuilt}
    seen_ids |= {p["id"] for p in custom}

    all_phases = inbuilt + custom
    for lp in llm_phases:
        if lp.get("id") not in seen_ids:
            lp["_relevance"] = lp.get("_relevance", 0.8)
            lp["_source"] = "llm"
            all_phases.append(lp)
            seen_ids.add(lp["id"])

    all_phases.sort(key=lambda p: p["_relevance"], reverse=True)
    return all_phases


def display_recommended_phases(phases: list[dict]) -> list[int]:
    """Show recommended phases and let user select which to run. Returns indices."""
    if not phases:
        print("No recommended phases to display.")
        return []

    if RICH:
        console.print(
            Panel.fit(
                "[bold magenta]Recommended Follow-up Phases[/bold magenta]\n"
                "[dim]Select phases to execute. These address gaps found in the readiness assessment.[/dim]",
                border_style="magenta",
            )
        )
        table = Table(show_lines=True, expand=True)
        table.add_column("#", style="bold cyan", width=4)
        table.add_column("Phase", style="white", ratio=4)
        table.add_column("Source", style="dim", width=8)
        table.add_column("Effort", style="yellow", width=8)
        table.add_column("Targets", style="green", width=14)
        table.add_column("Relevance", style="blue", width=10)

        for i, p in enumerate(phases, 1):
            targets = ", ".join(p.get("targets", []))
            relevance = f"{p.get('_relevance', 0):.0%}"
            source = p.get("_source", "inbuilt")
            source_colour = {"custom": "cyan", "llm": "yellow", "inbuilt": "dim"}.get(
                source, "dim"
            )
            table.add_row(
                str(i),
                p.get("title", "?"),
                Text(source, style=source_colour),
                p.get("effort", "?"),
                targets,
                relevance,
            )
        console.print(table)

        desc_panels = Panel(
            "\n\n".join(
                f"[bold]{i}. {p['title']}[/bold] [dim]({p.get('_source', 'inbuilt')})[/dim]\n[dim]{p.get('description', '')}[/dim]"
                for i, p in enumerate(phases, 1)
            ),
            title="Descriptions",
            border_style="blue",
        )
        console.print(desc_panels)
    else:
        print(f"\n{'=' * 60}")
        print("RECOMMENDED FOLLOW-UP PHASES")
        print(f"{'=' * 60}")
        for i, p in enumerate(phases, 1):
            targets = ", ".join(p.get("targets", []))
            relevance = f"{p.get('_relevance', 0):.0%}"
            source = p.get("_source", "inbuilt")
            print(
                f"\n  {i}. {p['title']} [{source}] [{p.get('effort', '?')}]  targets: {targets}  relevance: {relevance}"
            )
            print(f"     {p.get('description', '')[:120]}")

    if RICH:
        has_custom = any(p.get("_source") == "custom" for p in phases)
        if not has_custom:
            hint = Panel.fit(
                "[dim]Tip: Create [bold].vibecoder_phases.json[/bold] in the project directory to add your own custom phases[/dim]\n"
                "[dim]Or pass [bold]--custom-phases path/to/phases.json[/bold] as a CLI argument[/dim]\n"
                '[dim]Format: [bold][{"id": "...", "title": "...", "description": "...", "effort": "...", "targets": [...], "prompt": "..."}][/bold][/dim]',
                border_style="dim",
            )
            console.print(hint)
        console.print(
            "\n[bold]Enter phase numbers to execute (comma-separated), or 'all', or 'none':[/bold]"
        )
    else:
        print("\nEnter phase numbers to execute (comma-separated), 'all', or 'none':")

    choice = input("> ").strip().lower()
    if choice in ("", "none", "n"):
        return []
    if choice == "all":
        return list(range(len(phases)))

    indices = []
    for part in choice.split(","):
        part = part.strip()
        if part.isdigit():
            idx = int(part) - 1
            if 0 <= idx < len(phases):
                indices.append(idx)
    return sorted(set(indices))


async def execute_recommended_phase(
    phase: dict, phase_index: int
) -> tuple[int, list[str]]:
    """Run a single recommended phase: stream task, critique, write files, git commit."""
    label = f"Phase 4.{phase_index + 1}: {phase['title']}"
    if RICH:
        console.rule(f"[bold magenta]{label}[/bold magenta]")

    output, tokens = await stream_task(phase["prompt"], label=label)
    output = await self_critique(output, phase["prompt"])
    n_written, syntax_errs = write_files(output)
    _, git_msg = git_commit(f"phase(4.{phase_index + 1}): {phase['title']}")

    _log_jsonl(
        {
            "phase": "recommended",
            "sub_phase": phase["id"],
            "files": n_written,
            "tokens": tokens,
            "syntax_errors": syntax_errs,
        }
    )
    return n_written, syntax_errs


async def run_recommended_phases(readiness: dict) -> list[str]:
    """Orchestrate Phase 4: generate, display, and execute phases."""
    if RICH:
        console.rule(
            "[bold magenta]Phase 4: Recommended Follow-up Phases[/bold magenta]"
        )

    phases = await gather_recommended_phases(readiness)
    if not phases:
        msg = "No follow-up phases recommended."
        if RICH:
            console.print(f"[yellow]{msg}[/yellow]")
        return []

    RECOMMENDED_PHASES_FILE.write_text(json.dumps(phases, indent=2))
    selected = display_recommended_phases(phases)

    if not selected:
        msg = "Skipping follow-up phases."
        if RICH:
            console.print(f"[dim]{msg}[/dim]")
        return []

    executed: list[str] = []
    for idx in selected:
        phase = phases[idx]
        t0 = time.time()
        n_written, syntax_errs = await execute_recommended_phase(phase, idx)
        elapsed = f"{time.time() - t0:.0f}s"
        status = "WARN" if syntax_errs else "OK"
        row = {
            "idx": f"4.{idx + 1}",
            "phase": f"  {phase['title']}",
            "status": status,
            "files": n_written,
            "tokens": "-",
            "tests": "-",
            "elapsed": elapsed,
        }
        dashboard_rows.append(row)
        if RICH:
            console.print(_make_dashboard())
        executed.append(phase.get("id", phase.get("title", "?")))

    git_commit("phases: recommended follow-up phases completed")
    return executed


# =============================================================================
# 🎙️  STREAMING TASK RUNNER
# =============================================================================


async def stream_task(prompt: str, label: str = "") -> tuple[str, int]:
    stream = Runner.run_streamed(agent, prompt)
    collected: list[str] = []

    if RICH:
        console.rule(f"[bold cyan]{label}[/bold cyan]")
        with console.status("Streaming...") as status:
            async for event in stream.stream_events():
                if event.type == "raw_response_event" and isinstance(
                    event.data, ResponseTextDeltaEvent
                ):
                    chunk = event.data.delta
                    if chunk:
                        collected.append(chunk)
    else:
        print(f"\n--- {label} ---")
        async for event in stream.stream_events():
            if event.type == "raw_response_event" and isinstance(
                event.data, ResponseTextDeltaEvent
            ):
                chunk = event.data.delta
                if chunk:
                    print(chunk, end="", flush=True)
                    collected.append(chunk)
        print()

    full = "".join(collected)
    tokens = estimate_tokens(prompt) + estimate_tokens(full)
    return full, tokens


# =============================================================================
# 🤔  SELF-CRITIQUE
# =============================================================================


async def self_critique(output: str, task: str) -> str:
    critique_prompt = (
        f'You just produced the following output for the task:\n"{task}"\n\n'
        f"--- YOUR OUTPUT ---\n{output[:6000]}\n--- END OUTPUT ---\n\n"
        "Before any files are written, critically review your work:\n"
        "1. Are all imports correct and resolvable?\n"
        "2. Are there any TODO / placeholder / unimplemented stubs?\n"
        "3. Are environment variables consistently named?\n"
        "4. Are there any obvious logic bugs or missing error handling?\n"
        "5. Do the files listed match what the task actually required?\n\n"
        "If you find issues, output corrected files using the FILE: format.\n"
        "If everything looks good, reply ONLY with the single word: LGTM"
    )

    stream = Runner.run_streamed(critic_agent, critique_prompt)
    collected: list[str] = []

    if RICH:
        console.print("[dim]  Self-critique in progress...[/dim]")

    async for event in stream.stream_events():
        if event.type == "raw_response_event" and isinstance(
            event.data, ResponseTextDeltaEvent
        ):
            chunk = event.data.delta
            if chunk:
                collected.append(chunk)

    critique_result = "".join(collected).strip()

    if critique_result.upper() == "LGTM":
        if RICH:
            console.print("[green]  Self-critique passed[/green]")
        return output

    if RICH:
        console.print(
            "[yellow]  Self-critique found issues -- using corrected output[/yellow]"
        )
    return output + "\n\n" + critique_result


# =============================================================================
# 🚀  MAIN
# =============================================================================


async def main():
    if RICH:
        header = Panel.fit(
            "[bold cyan]VibeCoder -- Ralph Loop Build[/bold cyan]\n"
            "[dim]All 10 enhancements active[/dim]",
            border_style="cyan",
        )
        console.print(header)
    else:
        print("=== VibeCoder -- Ralph Loop Build ===\n")

    print(f"Output directory: {PROJECT_DIR}")
    print(f"Max fix iterations: {MAX_FIX_ITERATIONS}")

    # ── Setup development environment ──────────────────────────────────────
    if RICH:
        console.print("[bold blue]Setting up development environment...[/bold blue]")
    else:
        print("Setting up development environment...")

    setup_development_environment()

    git_init_if_needed()

    # ── Checkpoint resume ─────────────────────────────────────────────────
    checkpoint = load_checkpoint()
    start_loop = 1
    context = ""
    test_history: list[dict] = []

    existing_repo_summary = summarize_existing_project()
    if existing_repo_summary:
        if RICH:
            console.print(Panel.fit("[bold]Existing repository state detected[/bold]", border_style="blue"))
            console.print(Markdown(f"```text\n{existing_repo_summary}\n```"))
        else:
            print("\nExisting repository state detected:\n")
            print(existing_repo_summary)
        context += f"\n\n--- Existing repository state ---\n{existing_repo_summary}\n---"

    if checkpoint:
        print(
            f"\n[checkpoint] Found checkpoint from {checkpoint.get('saved_at', '?')} "
            f"(phase={checkpoint.get('phase')}, loop={checkpoint.get('loop_idx')})"
        )
        answer = input("Resume? [y/N] ").strip().lower()
        if answer == "y":
            start_loop = checkpoint["loop_idx"]
            context = checkpoint.get("context_tail", "")
            prefix = checkpoint.get("context_prefix", "")
            if prefix:
                context = prefix + "\n...\n" + context
            test_history = checkpoint.get("test_history", [])
            msg = f"Resuming from loop {start_loop}"
            if RICH:
                console.print(f"[green]{msg}[/green]")
            else:
                print(msg)
        git_history = get_git_commits(10)
        if git_history:
            context += f"\n\n--- Recent git history ---\n{git_history}\n---"
    else:
        git_history = get_git_commits(10)
        if git_history:
            context += f"\n\n--- Recent git history ---\n{git_history}\n---"

    # =========================================================================
    # Phase 1: Structured build loop
    # =========================================================================
    for i, task in enumerate(LOOP_TASKS, 1):
        if i < start_loop:
            continue

        t0 = time.time()
        label = f"Loop {i}/{len(LOOP_TASKS)}"
        row = {
            "idx": i,
            "phase": task[:55] + "...",
            "status": "RUN",
            "files": 0,
            "tokens": 0,
            "tests": "-",
            "elapsed": "-",
        }
        dashboard_rows.append(row)

        if RICH:
            console.print(_make_dashboard())

        prompt = task
        context = maybe_compress(context)
        if context:
            prompt += f"\n\n--- Context from previous loops ---\n{context[-4000:]}\n---"

        output, tokens = await stream_task(prompt, label=label)
        output = await self_critique(output, task)
        n_written, syntax_errs = write_files(output)
        _, git_msg = git_commit(f"build(loop-{i}): {task[:60]}")

        elapsed = f"{time.time() - t0:.0f}s"
        status = "WARN" if syntax_errs else "OK"
        row.update(
            {
                "status": status,
                "files": n_written,
                "tokens": f"~{tokens:,}",
                "tests": "n/a",
                "elapsed": elapsed,
            }
        )

        _log_jsonl(
            {
                "phase": "build",
                "loop": i,
                "files": n_written,
                "tokens": tokens,
                "syntax_errors": syntax_errs,
            }
        )

        context += f"\n\n[Loop {i} output]\n{output}"
        save_checkpoint("build", i + 1, context, test_history)

        if RICH:
            console.print(_make_dashboard())

    # =========================================================================
    # Phase 2: Autonomous fix loop
    # =========================================================================
    if RICH:
        console.rule("[bold yellow]Autonomous Fix Loop[/bold yellow]")
    else:
        print(f"\n{'=' * 70}")
        print(f"Entering autonomous fix loop (max: {MAX_FIX_ITERATIONS})")
        print(f"{'=' * 70}")

    prev_counts: dict | None = None

    for iteration in range(1, MAX_FIX_ITERATIONS + 1):
        t0 = time.time()

        if RICH:
            console.print(
                f"\n[bold]Fix iteration {iteration}/{MAX_FIX_ITERATIONS}[/bold]"
            )

        passed, test_output, counts = run_tests()
        test_summary = diff_test_results(prev_counts, counts)
        test_history.append(counts)
        prev_counts = counts

        row = {
            "idx": f"F{iteration}",
            "phase": "Fix iteration",
            "status": "OK" if passed else "FAIL",
            "files": 0,
            "tokens": 0,
            "tests": test_summary,
            "elapsed": "-",
        }
        dashboard_rows.append(row)

        if RICH:
            console.print(f"  Tests: {test_summary}")
            if test_output:
                console.print(test_output[:1500])
            console.print(_make_dashboard())
        else:
            print(f"  Tests: {test_summary}")
            if test_output:
                print(test_output[:1500])

        if passed:
            if RICH:
                console.print(
                    "\n[bold green]All tests passed! Build complete.[/bold green]"
                )
            else:
                print("\nAll tests passed! Build complete.")
            break

        if is_thrashing(test_history):
            msg = (
                f"Thrashing detected: no improvement in last {THRASH_WINDOW} iterations. "
                "Stopping fix loop."
            )
            if RICH:
                console.print(f"[bold red]{msg}[/bold red]")
            else:
                print(f"\n{msg}")
            break

        fix_prompt = (
            f"Fix iteration {iteration}. Test failures detected:\n\n"
            f"{test_output[:3000]}\n\n"
            f"Test delta: {test_summary}\n\n"
            "Diagnose root cause(s) and output ONLY the fixed files using the FILE: format. "
            "Do not add new features. After each file explain what was changed and why."
        )
        context = maybe_compress(context)
        if context:
            fix_prompt += f"\n\n--- Recent context ---\n{context[-2000:]}\n---"

        fix_output, tokens = await stream_task(fix_prompt, label=f"Fix {iteration}")
        fix_output = await self_critique(fix_output, f"fix iteration {iteration}")

        n_written, syntax_errs = write_files(fix_output)
        _, git_msg = git_commit(
            f"fix(iter-{iteration}): address test failures [{test_summary}]"
        )

        elapsed = f"{time.time() - t0:.0f}s"
        row.update({"files": n_written, "tokens": f"~{tokens:,}", "elapsed": elapsed})

        _log_jsonl(
            {
                "phase": "fix",
                "iteration": iteration,
                "files": n_written,
                "tokens": tokens,
                "test_counts": counts,
                "syntax_errors": syntax_errs,
            }
        )

        context += f"\n\n[Fix iteration {iteration}]\n{fix_output}"
        save_checkpoint("fix", iteration + 1, context, test_history)

        if RICH:
            console.print(_make_dashboard())
    else:
        msg = f"Reached max fix iterations ({MAX_FIX_ITERATIONS}). Some tests may still be failing."
        if RICH:
            console.print(f"[bold red]{msg}[/bold red]")
        else:
            print(f"\n{msg}")

    # =========================================================================
    # Phase 3: Production Readiness Assessment
    # =========================================================================
    if RICH:
        console.rule("[bold magenta]Production Readiness Assessment[/bold magenta]")
    else:
        print(f"\n{'=' * 70}")
        print("Production Readiness Assessment")
        print(f"{'=' * 70}")

    readiness_row = {
        "idx": "R",
        "phase": "Production Readiness Assessment",
        "status": "RUN",
        "files": 0,
        "tokens": 0,
        "tests": "-",
        "elapsed": "-",
    }
    dashboard_rows.append(readiness_row)
    if RICH:
        console.print(_make_dashboard())

    t0 = time.time()
    readiness = await assess_production_readiness()
    elapsed = f"{time.time() - t0:.0f}s"

    readiness_row.update(
        {
            "status": "OK"
            if readiness["verdict"] in ("PASS", "CONDITIONAL")
            else "FAIL",
            "elapsed": elapsed,
        }
    )

    display_readiness_dashboard(readiness)

    _log_jsonl({"phase": "readiness", **readiness})

    # =========================================================================
    # Phase 4: Recommended Follow-up Phases
    # =========================================================================
    executed_phases = await run_recommended_phases(readiness)

    # ── Final commit + cleanup ─────────────────────────────────────────────
    commit_msg = "build: final state after all loops + readiness assessment"
    if executed_phases:
        commit_msg += f" + follow-up: {', '.join(executed_phases)}"
    git_commit(commit_msg)
    clear_checkpoint()

    if RICH:
        console.print(_make_dashboard())
        extra = ""
        if executed_phases:
            extra = (
                f"\nFollow-up: [bold]{len(executed_phases)} phase(s)[/bold] executed"
            )
        footer = Panel.fit(
            f"[bold green]Build Complete[/bold green]\n"
            f"Project: [cyan]{PROJECT_DIR}[/cyan]\n"
            f"Readiness: [bold]{readiness['overall_score']}/100 ({readiness['verdict']})[/bold]"
            f"{extra}\n"
            f"Log:     [dim]{BUILD_LOG_FILE}[/dim]\n"
            f"Report:  [dim]{READINESS_FILE}[/dim]",
            border_style="green",
        )
        console.print(footer)
    else:
        print(f"\n{'=' * 60}")
        print("Build Complete")
        print(f"  Project:  {PROJECT_DIR}")
        print(f"  Readiness: {readiness['overall_score']}/100 ({readiness['verdict']})")
        if executed_phases:
            print(f"  Follow-up: {len(executed_phases)} phase(s) executed")
        print(f"  Log:      {BUILD_LOG_FILE}")
        print(f"  Report:   {READINESS_FILE}")


def main_entry():
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[interrupt] Build cancelled by user. Checkpoint saved for resume.")
    except Exception as exc:
        print(f"\n[FATAL] Unhandled exception: {exc}")
        import traceback

        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main_entry()
