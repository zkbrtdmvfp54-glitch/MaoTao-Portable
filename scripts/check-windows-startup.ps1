param(
    [Parameter(Mandatory)]
    [string]$ExecutablePath
)

$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path -LiteralPath $ExecutablePath).Path

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class MaoTaoStartupCheck
{
    private delegate bool WindowCallback(IntPtr window, IntPtr data);
    [DllImport("user32.dll")]
    private static extern bool EnumWindows(WindowCallback callback, IntPtr data);
    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowText(IntPtr window, StringBuilder text, int capacity);
    [DllImport("user32.dll")]
    private static extern bool EnumChildWindows(IntPtr parent, WindowCallback callback, IntPtr data);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr window, StringBuilder className, int capacity);
    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr window, out RECT rect);

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

    public static bool HasVisibleRenderedWindow(uint processId, string title)
    {
        IntPtr foundHwnd = IntPtr.Zero;
        EnumWindows((window, data) =>
        {
            GetWindowThreadProcessId(window, out uint owner);
            if (owner != processId || !IsWindowVisible(window)) return true;
            var text = new StringBuilder(256);
            GetWindowText(window, text, text.Capacity);
            if (text.ToString() == title)
            {
                foundHwnd = window;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        if (foundHwnd == IntPtr.Zero) return false;
        if (!GetWindowRect(foundHwnd, out RECT rect)) return false;
        int w = rect.Right - rect.Left;
        int h = rect.Bottom - rect.Top;
        if (w < 80 || h < 80) return false;

        bool hasWebViewChild = false;
        EnumChildWindows(foundHwnd, (child, data) =>
        {
            if (!IsWindowVisible(child)) return true;
            var cls = new StringBuilder(128);
            GetClassName(child, cls, cls.Capacity);
            if (cls.ToString().StartsWith("Chrome_WidgetWin", StringComparison.Ordinal))
            {
                hasWebViewChild = true;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        return hasWebViewChild;
    }
}
'@

$title = (Get-Content -LiteralPath (Join-Path $PSScriptRoot '../src-tauri/tauri.conf.json') -Raw |
    ConvertFrom-Json).app.windows | Where-Object label -eq 'pet' | Select-Object -ExpandProperty title
$process = Start-Process -FilePath $exe -WorkingDirectory (Split-Path -Parent $exe) -PassThru
try {
    $deadline = [DateTime]::UtcNow.AddSeconds(30)
    do {
        if ($process.HasExited) {
            throw "MAOTAO.exe exited with code $($process.ExitCode) before the pet window appeared."
        }
        if ([MaoTaoStartupCheck]::HasVisibleRenderedWindow($process.Id, $title)) {
            if ($process.WaitForExit(3000)) {
                throw "MAOTAO.exe exited with code $($process.ExitCode) after showing the pet window."
            }
            Write-Host 'MAOTAO.exe is running with a visible non-empty WebView2 pet window.'
            return
        }
        Start-Sleep -Milliseconds 250
    } while ([DateTime]::UtcNow -lt $deadline)
    throw 'MAOTAO.exe started but the pet window did not appear within 30 seconds.'
} finally {
    if (!$process.HasExited) { Stop-Process -Id $process.Id -ErrorAction SilentlyContinue }
}
