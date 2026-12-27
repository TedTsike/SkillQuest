using System;
using System.Runtime.InteropServices;
class LayoutProbe {
 [DllImport("user32.dll")] static extern IntPtr GetKeyboardLayout(uint tid);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
 static void Main(string[] args) {
   uint pid;
   uint tid=GetWindowThreadProcessId(new IntPtr(long.Parse(args[0])),out pid);
   if(tid==0 || pid!=uint.Parse(args[1]))throw new ArgumentException();
   Console.Write(GetKeyboardLayout(tid).ToInt64() & 65535);
 }
}
