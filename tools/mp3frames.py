import sys
d = open(sys.argv[1], "rb").read(); i = 0
if d[:3] == b"ID3": i = 10 + ((d[6] & 127) << 21 | (d[7] & 127) << 14 | (d[8] & 127) << 7 | (d[9] & 127))
first = i; br = {}; n = 0
B = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
while i + 4 < len(d):
    if d[i] == 0xFF and d[i + 1] & 0xE0 == 0xE0:
        bi = d[i + 2] >> 4; si = (d[i + 2] >> 2) & 3
        if 0 < bi < 15 and si < 3:
            b = B[bi]; sr = [44100, 48000, 32000][si]
            br[b] = br.get(b, 0) + 1; i += 144000 * b // sr + ((d[i + 2] >> 1) & 1); n += 1; continue
    i += 1
print("FRAMES", sys.argv[1], "audio_start", first, "frames", n, "bitrates", br, "tail_bytes", len(d) - i)
