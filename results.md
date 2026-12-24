# Results

Measured 2026-12-24 with Remotion 4.0.531 and 4.0.551 (newest), Chrome 159.0.8154.59 (headless), macOS 26.6.2 on Apple silicon, built-in speakers.

- **A (audio joins): still there in 4.0.551, no better than 4.0.531.** Smaller here than first seen in a private app (see the end).
- **B (seek shows the frame before): still there in 4.0.551**, on exactly the same frames as 4.0.531.

### Audio joins, all runs pooled (ms)

| Remotion | Audio | Rate | Runs | Join off by, median | Join off by, worst | Latest join, counted from first clip | Lost at clip start, worst | Silence at join, worst | Pitch kept |
|---|---|---|---|---|---|---|---|---|---|
| 4.0.531 | html5 | 1x | 3 | 5.5 | 14.5 | 54.5 | 3.0 | 3.0 | yes |
| 4.0.551 | html5 | 1x | 3 | 4.0 | 15.0 | 69.5 | 3.0 | 3.5 | yes |
| 4.0.531 | html5 | 1.25x | 3 | 5.0 | 21.5 | 64.0 | 0.0 | 27.5 | yes |
| 4.0.531 | html5 + AAC take + video | 1.25x | 2 | 5.5 | 21.5 | 64.0 | 0.0 | 27.0 | yes |
| 4.0.551 | html5 | 1.25x | 3 | 5.0 | 16.0 | 64.0 | 0.0 | 27.0 | yes |
| 4.0.551 | html5 + AAC take + video | 1.25x | 2 | 5.0 | 16.0 | 64.0 | 0.0 | 6.0 | yes |
| 4.0.531 | html5-nopitch | 1.25x | 2 | 5.3 | 16.0 | 74.5 | 3.1 | 24.5 | no |
| 4.0.551 | html5-nopitch | 1.25x | 2 | 5.5 | 21.5 | 69.0 | 3.0 | 24.0 | no |
| 4.0.531 | media | 1x | 1 | 0.0 | 0.0 | -15.0 | 0.5 | 1.0 | yes |
| 4.0.551 | media | 1x | 1 | 0.0 | 0.0 | -15.0 | 0.2 | 0.5 | yes |
| 4.0.531 | media | 1.25x | 1 | 0.0 | 0.0 | -15.0 | 0.2 | 0.5 | no |
| 4.0.551 | media | 1.25x | 1 | 0.0 | 0.0 | 28.0 | 0.6 | 1.0 | no |
| none | webaudio | 1x | 1 | 0.0 | 0.0 | 0.0 | 0.1 | 0.5 | yes |

How to read it:

- **Join off by:** how early or late a clip's first sound is, against the run's median. Constant delay cancels out.
- **Latest join, counted from first clip:** the same starts, but timed from the first clip's first sound.
- **Audio column:** `html5` is `<Html5Audio>`, `html5-nopitch` adds `preservePitch={false}`, `media` is `<Audio>` from `@remotion/media`, `webaudio` is plain Web Audio with no Player.
- **Silence at join:** the Web Audio control reads 0.5 ms, so that is the floor. The 24 to 27 ms cases are single joins; most are 3 ms at 1x and 6 ms at 1.25x.

### Plain `<audio>`, no Remotion

12 starts each. How far the element stays behind the wall clock after `play()`:

| Rate | preservesPitch | Median | Range |
|---|---|---|---|
| 1x | true | 68.3 ms | 58.8 to 69.9 ms |
| 1.25x | true | 85.0 ms | 64.9 to 87.1 ms |
| 1.25x | false | 68.4 ms | 48.8 to 69.9 ms |

So a plain `<audio>` element does start late (85 ms at 1.25x), but keeping the pitch accounts for only about 17 ms of that. Turning pitch-keeping off did not make the joins more even.

### Seeks in a paused Player

| Remotion | Case | One-frame steps wrong | Jumps wrong | Wrong by |
|---|---|---|---|---|
| 4.0.531 | @remotion/media Video, 1 s keyframes | 0/36 | 0/24 | - |
| 4.0.531 | Html5Video, 1 s keyframes | 13/36 | 5/24 | -1 |
| 4.0.531 | Html5Video, 1 s keyframes, trimBefore=45 | 12/36 | 3/24 | -1 |
| 4.0.531 | Html5Video, 1 s keyframes, trimBefore=45.5 | 0/36 | 0/24 | - |
| 4.0.531 | Html5Video, all keyframes | 0/36 | 0/24 | - |
| 4.0.531 | plain `<video>`, `t = n/30` | 13/36 | 5/24 | -1 |
| 4.0.531 | plain `<video>`, `t = n/30 rounded up to 1 µs` | 1/36 | 2/24 | -1 |
| 4.0.531 | plain `<video>`, `t = (n+0.5)/30` | 0/36 | 0/24 | - |
| 4.0.551 | @remotion/media Video, 1 s keyframes | 0/36 | 0/24 | - |
| 4.0.551 | Html5Video, 1 s keyframes | 13/36 | 5/24 | -1 |
| 4.0.551 | Html5Video, 1 s keyframes, trimBefore=45 | 12/36 | 3/24 | -1 |
| 4.0.551 | Html5Video, 1 s keyframes, trimBefore=45.5 | 0/36 | 0/24 | - |
| 4.0.551 | Html5Video, all keyframes | 0/36 | 0/24 | - |
| 4.0.551 | plain `<video>`, `t = n/30` | 13/36 | 5/24 | -1 |
| 4.0.551 | plain `<video>`, `t = n/30 rounded up to 1 µs` | 1/36 | 2/24 | -1 |
| 4.0.551 | plain `<video>`, `t = (n+0.5)/30` | 0/36 | 0/24 | - |

### Why the seeks miss

```
Remotion 4.0.531, Chrome 159.0.8154.59
  Html5Video, 1 s keyframes: wrong 18, early 18, early and wrong 18, offset of early ones (µs): -1
  Html5Video, 1 s keyframes, trimBefore=45: wrong 15, early 15, early and wrong 15, offset of early ones (µs): -1,-2
  Html5Video, 1 s keyframes, trimBefore=45.5: wrong 0, early 0, early and wrong 0, offset of early ones (µs): 
  Html5Video, all keyframes: wrong 0, early 18, early and wrong 0, offset of early ones (µs): -1
  plain <video>, t = n/30: wrong 18, early 18, early and wrong 18, offset of early ones (µs): -1
  plain <video>, t = n/30 rounded up to 1 µs: wrong 3, early 3, early and wrong 3, offset of early ones (µs): -1
  plain <video>, t = (n+0.5)/30: wrong 0, early 0, early and wrong 0, offset of early ones (µs): 
Remotion 4.0.551, Chrome 159.0.8154.59
  Html5Video, 1 s keyframes: wrong 18, early 18, early and wrong 18, offset of early ones (µs): -1
  Html5Video, 1 s keyframes, trimBefore=45: wrong 15, early 15, early and wrong 15, offset of early ones (µs): -1,-2
  Html5Video, 1 s keyframes, trimBefore=45.5: wrong 0, early 0, early and wrong 0, offset of early ones (µs): 
  Html5Video, all keyframes: wrong 0, early 18, early and wrong 0, offset of early ones (µs): -1
  plain <video>, t = n/30: wrong 18, early 18, early and wrong 18, offset of early ones (µs): -1
  plain <video>, t = n/30 rounded up to 1 µs: wrong 3, early 3, early and wrong 3, offset of early ones (µs): -1
  plain <video>, t = (n+0.5)/30: wrong 0, early 0, early and wrong 0, offset of early ones (µs): 
```

"Early" means `video.currentTime`, read back after the seek, is before the start of the wanted frame once both are rounded to whole microseconds. With 1 s keyframes, every early seek showed the wrong frame and every other seek was right. The all-keyframe file has the same early seeks but still shows the right frame.

Without the rounding, with 1 s keyframes: wrong seeks read back 0.67 to 1.67 µs before the frame's start, right seeks 0 to 0.33 µs before it.

## Not reproduced or not measured

- **77 to 101 ms join errors at 1.25x (measured in a private app on 4.0.531), and the lost first syllable:** not reproduced, also not with an AAC take plus a muted `<Html5Video>` in every Sequence (2 runs per version). No clip lost more than 3 ms of its start.
- **The faint click at a join:** not measured. The test signal jumps in pitch at every join, which would hide a click.
- **Other outputs and browsers:** no Bluetooth, no Safari or Firefox, no headed Chrome.
- **Noise:** the Mac was shared (load average about 5 to 14). The `media` and `webaudio` rows are one run each.
