# After Eleven — classroom review

The review copy runs 58 seconds. Frames 0–239 photograph the split-flap clock and the registered On-Ramp die. Frames 240–1391 use the seekable HyperFrames product composition. Stereo PCM starts at frame zero. Each edit frame spans 2,000 stereo sample pairs.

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

Extract the classroom picture source ZIP into the film checkout root. It contains the current capture manifest, native-resolution product negatives, an opening optical intermediate, the aligned stereo mix, the editable film code and the press/print art. The separate After Eleven sound ZIP supplies the editable stems and Foley.

To photograph the product again, create a sibling checkout at the capture revision and run its Vite server. The reviewed negative was shot in a fresh browser context at a fixed date. The same app session passes from Maya’s route through Jordan’s first exercises. Every sampled month uses the actual range control and its corresponding scenario date.

```sh
git worktree add --detach ../on-ramp-capture 26ac96a71cca14e4e2badc10d4ab10eb7e294f24
(cd ../on-ramp-capture && npm ci && npm run dev -- --host 127.0.0.1 --port 4176 --strictPort)
```

In a second terminal, run the capture only if new negatives are wanted. Set `CHROME_BIN` to the installed browser executable. Prepare the HyperFrames project from the archive or the new negatives.

```sh
export CHROME_BIN="$(command -v google-chrome)"
node film/capture.mjs
.shots/film-venv/bin/python film/reel/prepare.py
python3 -m http.server 4190 --bind 127.0.0.1 --directory .shots/reel/edit
```

The optical intermediate is included. To change its camera or lighting, run the first line below in a second terminal while the server runs. The product render uses the paused GSAP timeline registered with HyperFrames. FFmpeg conforms both reels, adds the opening’s two lines of narrative and embeds the music credits. The final command decodes both streams, checks the 1,392 frames and measures encoded-audio correlation against the same PCM master at twelve edit points.

```sh
OPTICS_OUT="$PWD/.shots/reel/clock-die.mp4" node film/reel/optics.mjs
.shots/tools/node_modules/.bin/hyperframes lint .shots/reel/edit
.shots/tools/node_modules/.bin/hyperframes render .shots/reel/edit \
  --fps 24 --workers 1 --quality high --crf 15 --low-memory-mode \
  --output "$PWD/.shots/reel/product-review.mp4"
.shots/film-venv/bin/python film/reel/finish.py
.shots/film-venv/bin/python film/reel/verify.py
```
