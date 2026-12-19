# Job Posting Analyzer

A Chrome extension for the EAGV4 Session 2 assignment. It extracts a job posting from the active page or from pasted text, streams a Gemini response, validates every completed response against a schema, and retries once with the validation error when validation fails. The extension uses Google Gemini API directly.

## Features

- Read a job posting from the active tab or paste its text.
- Stream the model response, then display a structured overview of the role.
- Request schema-constrained JSON and validate the complete response locally.
- Retry once with the validation error if parsing or validation fails.
- Compare two Gemini models on five fixed examples using the included evaluation script.

## Install and try

1. Obtain a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). API usage may incur charges.
2. Clone or download this repository. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension` folder in this project.
4. Open the extension, paste your Gemini API key, and either paste a job posting or click **Use current page**. Review page text before submitting it, then click **Analyze job**.
5. Watch the streamed JSON; once complete, the validated analysis appears. The model ID can be edited if your account does not have access to the default.

Your key is stored unencrypted in Chrome's local extension storage on this device. Remove it from the field to delete the stored value, or remove the extension. Do not distribute the extension with a key in it. Text you submit is sent to Google; avoid sending confidential content. The page extractor grabs visible body text (up to 40,000 characters), which can include navigation and other unrelated or private content. Some browser pages and restricted sites cannot be read; paste the posting instead. Closing the popup interrupts an in-progress request.

## Baseline comparison

**Status:** The live comparison has not yet been run. The table below is a placeholder, not measured results. Run the evaluation with your own API key and report the generated results.

| Model | Task success | Valid JSON rate | Average latency | Total cost |
| --- | --- | --- | --- | --- |
| Gemini 3.5 Flash | Not run | Not run | Not run | Not run |
| Gemini 3.5 Flash-Lite | Not run | Not run | Not run | Not run |

### Run the comparison

Requires Node.js 18 or newer. From this project folder:

```sh
read -s 'GEMINI_API_KEY?Gemini API key: '  # zsh; paste key, then press Enter
export GEMINI_API_KEY
npm run evaluate
unset GEMINI_API_KEY
```

The script runs five fixed synthetic postings on `gemini-3.5-flash` and `gemini-3.5-flash-lite` by default, subject to your account's model access. To change models, set `MODELS` to two comma-separated model IDs. This sends ten requests at minimum and can incur charges; a validation retry adds a request. Each run replaces `evaluation/results.md` and `evaluation/results.json`. These files are ignored by Git because they can contain model responses and input-derived information. Review them before sharing; copy the summary into this README if you want to publish the results.

For cost, look up the current standard text input and output prices for your models on [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) and supply USD per million tokens before running. For example, **replace the placeholders with actual numbers**:

```sh
export PRICES_USD_PER_MILLION='{"gemini-3.5-flash":{"input":INPUT_PRICE,"output":OUTPUT_PRICE},"gemini-3.5-flash-lite":{"input":INPUT_PRICE,"output":OUTPUT_PRICE}}'
```

The pricing string must be valid JSON with numeric prices. Output tokens include reported thinking tokens via total minus prompt tokens; verify whether this reflects your models' billing and whether different pricing tiers or caching apply. If rates or token counts are unavailable, cost is shown as unavailable rather than guessed.

### Measurement definitions

- **Task success:** all specified checks for that example pass. Checks use case-insensitive substring matching for listed fields and exact null for explicitly absent fields. This is a rough automated proxy; inspect `results.json` manually for wrong or invented details and update your report with findings.
- **Valid JSON:** the final response passes JSON parsing and local schema validation, including after the optional retry. API failures count as unsuccessful in both rates. Each denominator is all five tasks. The individual `attempts` record exposes retries.
- **Average latency:** elapsed wall-clock time from before the first request to the validated response or exhausted retry, including retries. It is unavailable for the aggregate if an API/network error prevented timing a case.
- **Total cost:** input and output tokens across all attempts, multiplied by the supplied prices. It is unavailable if any usage or prices are missing. API failures can still be billable; an unknown cost is not zero.

`evaluation/results.json` includes the individual outputs and errors. Keep it private if testing with real postings. Model and price availability can change; verify IDs and rates before running.

## Project structure

- `extension/` — Chrome extension, including the schema, streaming client, and validator.
- `evaluation/cases.json` — five synthetic job postings and expected checks.
- `evaluation/run.js` — two-model evaluation and report generation.
- `evaluation/core.test.js` — tests using mocked API responses.

## Tests

Run `npm test`. Tests mock the streaming provider; they check schema validation, retry with error feedback, streamed chunks, usage aggregation, and the retry limit. A real API run and a Chrome UI check are still necessary to verify your environment.

API references: [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) and [streaming responses](https://ai.google.dev/gemini-api/docs/text-generation#generate-a-text-stream).
