# Website With Ads · Ad blocker test and Playwright example

[Website With Ads](https://websitewithads.com/) shows what happens to four ad placements on the same news article when you change a browser or DNS setting. **An empty slot alone doesn’t prove your ad blocker worked.**

- **Testing your own blocker?** [Compare settings in your browser](#test-an-ad-blocker-in-your-browser). No code needed.
- **Automating a check?** [Run the Playwright example](#run-the-playwright-example) to get JSON from two simulations.
- **Working with an AI assistant?** [Copy the LLM prompt](#interpret-results-with-an-llm) to run a simulation or explain your results.

[Preview the two layouts side by side](https://websitewithads.com/en/?mode=compare) without contacting ad networks.

## Test an ad blocker in your browser

1. Open the [live PubMatic test](https://websitewithads.com/en/?mode=pubmatic#lab) in the browser you’re testing. This contacts the provider and may load partner resources.
2. Wait for all four results. Record each placement’s status and click **Save as baseline**. The tab saves only the visible count.
3. Change one protection setting. Reload the same tab and record the results. Keep the provider, network, window size and orientation fixed.
4. Restore the original setting, reload and record the results. Did the original pattern return?

In [a Firefox for Android recording](https://websitewithads.com/android/#firefox), switching from Standard to Strict and back gave **4 → 0 → 4** visible ads. That reversal suggests the setting affected this run. Several slots can share one script.

**Seeing zero ads?** [Empty](https://websitewithads.com/help/#empty) means the provider supplied no usable ad. [No response](https://websitewithads.com/help/#fail) can mean a timeout. [Hidden](https://websitewithads.com/help/#hidden) can reflect a layout rule. Check the browser log for a matching request.

**Testing Pi-hole?** Follow the [Pi-hole DNS check](https://websitewithads.com/pihole-ad-test/). Match the device, time and host in the query log. An entry marked *Blocked* confirms that specific DNS lookup was filtered.

## Run the Playwright example

Use this for repeatable checks of the page’s simulated states. [`check.mjs`](./check.mjs) starts a temporary Chromium profile without your extensions. It visits only the [sample](https://websitewithads.com/en/?mode=sample) and [simulated blocking](https://websitewithads.com/en/?mode=blocked) pages and rejects third-party page requests.

Before the page scripts run, the example opts out of site analytics for `websitewithads.com` in that temporary profile. Use the live test above to check your own ad blocker or DNS settings.

With Git, Node.js 20+ and npm installed, run these commands in a terminal.

```sh
git clone https://github.com/pelagus/websitewithads.git
cd websitewithads
npm install --prefix . --no-save playwright@1.66.1
npx playwright install --only-shell chromium
node check.mjs
```

**Success** prints JSON with `"simulation": true`, a timestamp, the viewport and two runs. Each run records the URL, mode and four named placements.

| Mode | Expected `state` | What it verifies |
| --- | --- | --- |
| `sample` | 4 × `filled` | The page marked each sample slot as filled. |
| `blocked` | 4 × `disabled` | The simulation deliberately removed all four samples. |

A nonzero exit means the check failed, including if either page tries to contact a third party. If the Chromium headless shell is missing, repeat `npx playwright install --only-shell chromium`. For a timeout or unexpected state, open the two simulation links above to check that the pages load.

## Interpret results with an LLM

Give a coding agent the prompt below, or paste it into a chat with your [Playwright JSON](#run-the-playwright-example) or [live results](#test-an-ad-blocker-in-your-browser). For each live run, include the URL, browser, setting and four slot statuses. Omit personal data from logs.

```text
Analyze my Website With Ads results. If I supply no results and you can
run commands, use a clean directory and run only the Playwright simulation
from https://github.com/pelagus/websitewithads following its README.
If you cannot run it, ask me for the JSON or my live readings.

Report the observed URL, mode and counts by state for each run.
In sample and blocked modes, the site sets the states itself.
Never infer extension or DNS filtering from a simulation.

For a live comparison, ask for any missing baseline, changed or restored
run before judging the setting. Separate visible, hidden, empty and
unanswered slots. Even four empty slots can mean no ad was available.
Summarize what changed, what remains uncertain and one next check.
```

**Example interpretation** — “The sample reported four filled slots. Simulated blocking reported four disabled slots, as expected. To test your extension, repeat the [live comparison](#test-an-ad-blocker-in-your-browser) in the browser where it’s installed.”
