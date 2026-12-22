"""Run the real input routine on a disposable PTY. Never echo captured output."""
import os, pty, select, subprocess, sys, termios
master, slave = pty.openpty()
before = termios.tcgetattr(slave)
mode = sys.argv[1]
dummy = b'123456:' + b'z' * 29
script = """
import {hidden,confirm} from './access.mjs'
try {
  await confirm('Settings checked?')
  const value=await hidden()
  await confirm('Bind locally?')
  process.exitCode=value==='123456:'+'z'.repeat(29)?0:2
} catch {process.exitCode=1}
"""
child = subprocess.Popen(['node','--input-type=module','-e',script],
                         stdin=slave,stdout=slave,stderr=slave)
try:
    output = b''
    def answer():
        prompt=b''
        while b'confirm >' not in prompt:
            assert select.select([master],[],[],3)[0]
            prompt += os.read(master,4096)
        os.write(master,b'YES\r')
        return prompt
    output += answer()
    while b'hidden) >' not in output:
        assert select.select([master],[],[],3)[0]
        output += os.read(master,4096)
    assert not termios.tcgetattr(slave)[3] & termios.ECHO
    os.write(master,dict(accept=dummy+b'\r',cancel=b'abc\x03',blank=b'\r',decline=b'abc\x04')[mode])
    if mode=='accept': output += answer()
    assert child.wait(timeout=3) == (0 if mode=='accept' else 1)
    while select.select([master],[],[],0.05)[0]:
        output += os.read(master,4096)
    assert dummy not in output and b'abc' not in output
    assert termios.tcgetattr(slave) == before
finally:
    if child.poll() is None: child.kill()
    os.close(master)
    os.close(slave)
