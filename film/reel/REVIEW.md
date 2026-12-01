# After Eleven — classroom review

The review copy runs 58 seconds. At 30 fps, frames 0–299 photograph the split-flap clock and the registered On-Ramp die. Frames 300–1739 use the seekable HyperFrames product composition. Stereo PCM starts at frame zero. Each edit frame spans 1,600 stereo sample pairs.

## Incorporate the approved picture

Run these steps from the integration checkout **after Joshua approves a particular film commit**. Replace `APPROVED_COMMIT` with that film commit’s hash. The first command restores the reviewed MP4 and credits without merging the film branch.

```sh
git restore --source=APPROVED_COMMIT --worktree -- \
  public/film/on-ramp-launch.mp4 film/CREDITS.md 'film/reel/Sound sources.md'
npm ci
npm run build
npm run preview
```

Open the preview at `/#/launch` and choose **Play film**. The theatre checks for the file when Vite starts the build. It hands off to the live demo when playback ends. Retain the credits with every classroom distribution. The MP4’s comment also carries the two required recording attributions.

## Re-edit or rebuild

Use Node 22.19 or later, Chrome or Chromium, FFmpeg with libx264 and AAC, and Python with the dependencies in `film/requirements.txt`. The original build used Chrome 156 and Node 24.22.2 on Linux. Install the repo dependencies and the separate film tools from the film checkout root.

```sh
npm ci
npm install --prefix .shots/tools hyperframes@0.10.4 gsap@3.13.0 esbuild@0.28.2
python3 -m venv .shots/film-venv
.shots/film-venv/bin/pip install -r film/requirements.txt
```

From the film checkout root, extract the reusable inputs from the previous classroom picture source ZIP. This keeps the current render scripts in place and reuses the exact captures and stereo mix reviewed at 24 fps.

```sh
unzip After-Eleven-Classroom-Picture-Edit.zip '.shots/classroom/*' '.shots/reel/review-art/*' '.shots/reel/sound-edit/*'
```

The archive also includes the previous edit’s code and 24 fps optical intermediate. The separate After Eleven sound ZIP supplies the editable stems and Foley.

To photograph the product again, create a sibling checkout at the capture revision and run its Vite server. The reviewed negative was shot in a fresh browser context at a fixed date. The same app session passes from Maya’s route through Jordan’s first exercises. Every sampled month uses the actual range control and its corresponding scenario date.

```sh
git worktree add --detach ../on-ramp-capture 26ac96a71cca14e4e2badc10d4ab10eb7e294f24
(cd ../on-ramp-capture && npm ci && npm run dev -- --host 127.0.0.1 --port 4176 --strictPort)
```

In a second terminal, run the capture only if new negatives are wanted. Set `CHROME_BIN` to the installed browser executable. Prepare the HyperFrames project from the archive or the new negatives.

```sh
export CHROME_BIN="$(command -v google-chrome)"
node film/capture.mjs
.shots/film-venv/bin/python film/reel/prepare.py --fps 30
python3 -m http.server 4190 --bind 127.0.0.1 --directory .shots/reel/edit
```

While the server runs, render the opening directly from its WebGL camera at 30 samples per second. The product render uses the paused GSAP timeline registered with HyperFrames. FFmpeg conforms both reels, adds the opening’s two lines of narrative and embeds the music credits. The final command decodes both streams, checks all 1,740 presentation timestamps and measures encoded-audio correlation against the same PCM master at twelve edit points.

```sh
FILM_FPS=30 OPTICS_OUT="$PWD/.shots/reel/clock-die-30.mp4" node film/reel/optics.mjs
.shots/tools/node_modules/.bin/hyperframes lint .shots/reel/edit
.shots/tools/node_modules/.bin/hyperframes render .shots/reel/edit \
  --fps 30 --workers 1 --quality high --crf 15 --low-memory-mode \
  --output "$PWD/.shots/reel/product-review-30.mp4"
.shots/film-venv/bin/python film/reel/finish.py --fps 30 \
  --optics .shots/reel/clock-die-30.mp4 --product .shots/reel/product-review-30.mp4
.shots/film-venv/bin/python film/reel/verify.py --fps 30
```
