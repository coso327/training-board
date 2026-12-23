# Training board

A personal web app for lifting, bouldering, running and food. Your logs stay on your phone.

## Put it online (about 10 minutes, on a computer)

1. Unzip the download.
2. Sign in at github.com, or make a free account.
3. Create a new repository named `training-board`. Set it to Public.
4. On its page choose "uploading an existing file". Drag in every file from the unzipped folder, not the folder itself. Press "Commit changes".
5. Open Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", then branch `main` and folder `/ (root)`. Save.
6. After a minute or two the page shows your address: `https://YOUR-NAME.github.io/training-board/`

The repository holds only the app's code. Never upload a backup file or your Strava client secret to it.

## Put it on your iPhone

1. Open the address in Safari.
2. Tap Share, then "Add to Home Screen".
3. Open it from the new icon **before** you set it up. The icon and Safari keep separate data.

## Runs

Type runs in with Run, Log a run. To bring in Strava runs for free, use Run, Upload runs, which explains the steps.
Automatic Strava sync needs a paid Strava subscription. It is under Settings, Strava sync.

## Change the app later

Upload the changed files to the same repository. Your logs are not affected.
Climbing sessions and finger hangs are in `plan.js`. Lifting routines and the weekly plan can be edited in the app.

## Credits

Food data: USDA FoodData Central, and Open Food Facts under the ODbL. Barcode reading: ZXing (Apache 2.0). Typeface: Sofia Sans (OFL).
