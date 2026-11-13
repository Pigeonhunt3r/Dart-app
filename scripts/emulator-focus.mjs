// Only unrelated apps known to block the disposable emulator may be stopped.
// An Oche Club ANR, unknown package or unfocused window must still fail the run.
const backgroundApps=new Set(['com.google.android.apps.nexuslauncher','com.google.android.apps.messaging']);
export function backgroundAnrPackage(windows){
 const focus=windows.split('\n').find(line=>line.includes('mCurrentFocus='));
 const owner=focus?.match(/Application Not Responding: ([\w.]+)/)?.[1];
 return backgroundApps.has(owner)?owner:null;
}
