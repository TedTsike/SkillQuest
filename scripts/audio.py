from pathlib import Path
import sys
sys.path.insert(0,'test-output/audio-tools')
import soundfile as sf
import numpy as np
dest=Path('public/speech')
dest.mkdir(exist_ok=True)
for f in Path('public/mandarin').glob('*.wav'):
    x,r=sf.read(f,dtype='int16')
    out=dest/(f.stem+'.flac')
    sf.write(out,x,r,subtype='PCM_16')
    y,t=sf.read(out,dtype='int16')
    assert r==t and np.array_equal(x,y), f
print('Lossless audio verified',len(list(dest.glob('*.flac'))))
