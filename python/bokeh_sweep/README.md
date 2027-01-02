# Resume a Bokeh parameter sweep after closing the tab

[Bokeh’s Duffing oscillator](https://github.com/bokeh/bokeh/blob/3.10.2/examples/server/app/duffing_oscillator.py) lets you adjust the forcing and watch the motion. What changes across a whole range of amplitudes? Save 21 simulations, close the dashboard and run them in another process. A new Bokeh session can plot the finished points while the rest are still pending.

This small sweep is quick enough to run inline. Use the worker pattern when repeating the computation would be expensive. Reuse a suitable queue if you have one. Here one operator uses the SQLite worker from Primitive’s Python starter on a private, persistent disk. Everyone who can reach the app shares the same data and controls. Keep it on your machine.

**Already clicked Save or unsure?** [Check the original sweep](#check-the-original-sweep) before doing anything else.

## Start in a fresh directory

Use Bash or Zsh, CPython 3.12+ with SQLite, `curl` and `shasum`. Get permission to download dependencies and run the example. From a reviewed examples checkout, copy the scripts and create a virtual environment. Stop on any error.

```sh
umask 077
mkdir -m 700 "$HOME/bokeh-sweep" &&
  cp python/bokeh_sweep/*.py "$HOME/bokeh-sweep/" &&
  cd "$HOME/bokeh-sweep" &&
  python3 -m venv .venv &&
  . .venv/bin/activate &&
  python3 -EB -m pip install --only-binary=:all: bokeh==3.10.2
```

Review [the worker source](https://github.com/primitivesystemsdev/examples/tree/python-worker-2e3e4c09/python/first_worker). Download and check the wheel. Its generator copies the worker into `report_jobs/`. Replace the sample calculation with the oscillator before saving any requests.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.16-py3-none-any.whl
curl -fL --proto '=https' --proto-redir '=https' -o "$wheel" \
  "https://github.com/primitivesystemsdev/examples/releases/download/python-worker-2e3e4c09/$wheel" &&
  printf '%s  %s\n' 'c02e301f318820bef9e0cbbb15515dc0b2dd9b968dc98a6ba8503e3ad09492dc' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' report_jobs --app-jobs &&
  cp oscillator.py report_jobs/calculation.py
```

Review the generated files and run the tests. They use temporary queues. The last command creates the trial’s `sweep.sqlite` once.

```sh
python3 -EBS -m unittest -v test_sweep &&
  python3 -EB -m unittest -v check_document &&
  python3 -EBS sweep.py init
```

## Stop the dashboard and run one simulation

```sh
python3 -EB -m bokeh serve --address 127.0.0.1 --port 5006 \
  --allow-websocket-origin 127.0.0.1:5006 app.py
```

Open [the local dashboard](http://127.0.0.1:5006/app). Leave damping at **0.20**, click **Save 21 unsaved amplitudes** and wait for **21 pending**. Close the tab and press Ctrl-C in the terminal to stop Bokeh. In the same directory run these commands separately.

```sh
python3 -EBS sweep.py work 0.20 --once
python3 -EBS sweep.py status 0.20
```

Expect `1 complete, 20 pending, 0 unsaved`. Start Bokeh again with the same command. At zero drive the oscillator stays at rest, so all 24 samples land on the same dot at position 1.

In a second terminal, finish just this sweep.

```sh
cd "$HOME/bokeh-sweep" &&
  .venv/bin/python3 -EBS sweep.py work 0.20
```

Expect `Computed 20`. Click **Refresh** to see 21 completed amplitudes. Switch damping to **0.30** for a separate, empty plot. Switch back to **0.20** to recover the first result. Changing the selection never starts work.

## Check the original sweep

If a reply went missing or a process stopped, return to the original folder. Never run `init` to recover a queue. If `sweep.sqlite` is missing, stop. Keep any `-journal`, `-wal` and `-shm` files with the original data and look for a consistent backup.

Run `python3 -EBS sweep.py status 0.20` with the damping you chose. It checks the saved inputs and calculation revision without submitting jobs. Stop on a mismatch, missing database, unexpected counts or uncertainty about the folder. Keep the original code, database and any SQLite sidecars together.

Each amplitude commits separately. If saving stopped partway through, verify the counts and the selected damping before explicitly saving just the remaining amplitudes. A worker refuses an incomplete set. Once all 21 are saved and the previous worker has stopped, `work` finishes only pending simulations. A computation interrupted before its result commits can repeat. Keep the function free of side effects.

## Read the plot

[oscillator.py](oscillator.py) integrates `x'' + d x' - x + x³ = A cos(t)` with fourth-order Runge–Kutta and 128 steps per cycle. Each amplitude starts at position 1 with zero velocity. After 120 cycles the worker records one position per cycle for 24 cycles. A vertical spread means the mass returned to different positions at the same phase of the drive. A short numerical run alone cannot establish chaos.
