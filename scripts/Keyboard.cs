// Scope the request to this Electron window. Never load a new layout or change an installed profile.
using System;
using System.Runtime.InteropServices;
using System.Threading;
class Keyboard {
 [DllImport("user32.dll")] static extern int GetKeyboardLayoutList(int n, [Out] IntPtr[] layouts);
 [DllImport("user32.dll")] static extern IntPtr GetKeyboardLayout(uint tid);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window,uint message,IntPtr w,IntPtr l);
 static void Main(string[] args){
 var window=new IntPtr(long.Parse(args[0]));
 uint pid;
 uint thread=GetWindowThreadProcessId(window,out pid);
 if(thread==0||pid!=uint.Parse(args[1]))return;
 var before=GetKeyboardLayout(thread);
 var layouts=new IntPtr[64];
 int n=GetKeyboardLayoutList(layouts.Length,layouts);
 long target=long.Parse(args[2]);
 if(target==0&&GetForegroundWindow()!=window)return;
 if(target!=0&&(GetKeyboardLayout(thread).ToInt64()&65535)!=2052)return;
 for(int i=0;i<n;i++){
 var layout=layouts[i];
 if(target==0?(layout.ToInt64()&65535)!=2052:layout.ToInt64()!=target)continue;
 if(before!=layout){
 if(!PostMessage(window,0x0050,IntPtr.Zero,layout))return;
 for(int j=0;j<20&&GetKeyboardLayout(thread)!=layout;j++)Thread.Sleep(15);
 }
 if(GetKeyboardLayout(thread)==layout)Console.Write(before.ToInt64());
 return;
 }
 }
}
