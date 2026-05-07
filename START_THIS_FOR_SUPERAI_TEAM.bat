@echo off
title 🤖 SUPER AI TEAM - Autonomous Launch Mode
color 0B
cls

echo.
echo ╔════════════════════════════════════════════════════════════════════════╗
echo ║                                                                        ║
echo ║          🚀 SUPER AI TEAM - AUTONOMOUS LAUNCH MODE 🚀                 ║
echo ║                                                                        ║
echo ║              Working Non-Stop Until DApp is Launch Ready              ║
echo ║                                                                        ║
echo ╚════════════════════════════════════════════════════════════════════════╝
echo.

cd /d "%~dp0"

echo [INFO] Checking authentication status...
echo.

REM Check Codex authentication
codex --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Codex CLI not installed!
    echo    Run: npm install -g @openai/codex
    echo.
    pause
    exit /b 1
)

echo ✅ Codex CLI: Installed
echo.

REM Check GitHub authentication
gh auth status >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  GitHub not authenticated
    echo    Run: gh auth login
    echo.
) else (
    echo ✅ GitHub CLI: Authenticated
    echo.
)

echo ╔════════════════════════════════════════════════════════════════════════╗
echo ║                      🤖 CURRENT TEAM MEMBERS                           ║
echo ╠════════════════════════════════════════════════════════════════════════╣
echo ║                                                                        ║
echo ║  1. 🧠 Claude Sonnet 4.5      - Lead Code Analyst                     ║
echo ║  2. 💡 OpenAI Codex            - Logic ^& Code Specialist              ║
echo ║  3. ⚡ Grok Code Fast 1        - Performance Expert                    ║
echo ║  4. 🔬 DeepSeek V3.2-Exp       - Architecture ^& Reasoning             ║
echo ║  5. 🛡️  GitHub Copilot          - Security ^& Patterns                  ║
echo ║                                                                        ║
echo ╚════════════════════════════════════════════════════════════════════════╝
echo.

echo ╔════════════════════════════════════════════════════════════════════════╗
echo ║                         OPERATION MODES                                ║
echo ╠════════════════════════════════════════════════════════════════════════╣
echo ║                                                                        ║
echo ║  [1] 🚀 AUTONOMOUS LAUNCH MODE (RECOMMENDED)                          ║
echo ║      Runs continuously until DApp is ready for launch                 ║
echo ║      - Auto-backs up to D: drive every hour                           ║
echo ║      - Updates documentation automatically                            ║
echo ║      - Works through launch readiness tasks                           ║
echo ║      - Handles errors and continues                                   ║
echo ║                                                                        ║
echo ║  [2] Interactive Mode - Manual task assignment                        ║
echo ║  [3] Scan a file      - Full team code analysis                       ║
echo ║  [4] Check progress   - View launch readiness status                  ║
echo ║  [5] Create backup    - Backup to D: drive now                        ║
echo ║  [6] Exit                                                             ║
echo ║                                                                        ║
echo ╚════════════════════════════════════════════════════════════════════════╝
echo.

set /p choice="Select option (1-6): "

if "%choice%"=="1" goto autonomous
if "%choice%"=="2" goto interactive
if "%choice%"=="3" goto scanfile
if "%choice%"=="4" goto checkprogress
if "%choice%"=="5" goto backup
if "%choice%"=="6" goto end

echo Invalid choice. Exiting...
goto end

:autonomous
echo.
echo ╔════════════════════════════════════════════════════════════════════════╗
echo ║                                                                        ║
echo ║                🚀 STARTING AUTONOMOUS LAUNCH MODE 🚀                  ║
echo ║                                                                        ║
echo ╚════════════════════════════════════════════════════════════════════════╝
echo.
echo [STEP 1/2] Creating initial smart backup to D: drive...
echo            (Incremental - only changed files, git-based)
echo.
call ..\SMART_BACKUP_TO_D.bat
echo.
echo ✅ Initial backup complete!
echo.
echo [STEP 2/2] Starting autonomous orchestrator...
echo.
echo ⚠️  IMPORTANT: This will run continuously until DApp is ready for launch
echo    The orchestrator will:
echo    - Work through 70+ launch readiness tasks
echo    - Create backups every hour
echo    - Update documentation every 30 minutes
echo    - Handle errors and continue working
echo    - Stop automatically when launch criteria are met
echo.
echo    Press CTRL+C to stop at any time (progress will be saved)
echo.
pause
echo.
echo 🚀 STARTING ORCHESTRATOR - DO NOT CLOSE THIS WINDOW 🚀
echo.
node autonomous-launch-orchestrator.js
echo.
echo ╔════════════════════════════════════════════════════════════════════════╗
echo ║                                                                        ║
echo ║              🏁 AUTONOMOUS MODE STOPPED 🏁                            ║
echo ║                                                                        ║
echo ║  Check logs/launch-progress.log for full details                      ║
echo ║  Check 04_DOCUMENTATION/LAUNCH_PROGRESS.md for status                 ║
echo ║                                                                        ║
echo ╚════════════════════════════════════════════════════════════════════════╝
echo.
pause
goto end

:interactive
echo.
echo 🤖 Starting Interactive AI Team Mode...
echo.
echo You'll work directly with Claude (Team Manager)
echo Claude will coordinate the AI team based on your requests
echo.
node ai-team.js
goto end

:scanfile
echo.
set /p filepath="Enter file path to analyze: "
if "%filepath%"=="" (
    echo No file specified. Exiting...
    goto end
)
echo.
echo 🔍 Scanning: %filepath%
echo.
node scan-code.js "%filepath%"
echo.
pause
goto end

:checkprogress
echo.
echo ╔════════════════════════════════════════════════════════════════════════╗
echo ║                    📊 LAUNCH READINESS STATUS                          ║
echo ╚════════════════════════════════════════════════════════════════════════╝
echo.
if exist "LAUNCH_READINESS_TASKS.json" (
    echo Reading task status...
    echo.
    REM Display metrics from JSON (basic version)
    type LAUNCH_READINESS_TASKS.json | findstr /C:"completionPercentage" /C:"totalTasks" /C:"completedTasks"
    echo.
    echo.
    echo Full task list: LAUNCH_READINESS_TASKS.json
    echo Progress report: ..\04_DOCUMENTATION\LAUNCH_PROGRESS.md
    echo Progress log: logs\launch-progress.log
) else (
    echo ❌ Task file not found!
    echo    Make sure LAUNCH_READINESS_TASKS.json exists
)
echo.
pause
goto end

:backup
echo.
echo 💾 Creating smart incremental backup to D: drive...
echo.
call ..\SMART_BACKUP_TO_D.bat
echo.
pause
goto end

:end
echo.
echo 👋 Super AI Team session ended.
echo.
pause
