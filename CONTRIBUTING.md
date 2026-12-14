# Contributing

Bug reports, suggestions and pull requests are welcome. The app is meant to stay simple: please open an issue to discuss larger features before writing code.

## License of contributions

learn2learn is released under the PolyForm Noncommercial License 1.0.0 (see [LICENSE](LICENSE)). By submitting a contribution you agree that:

- you wrote it yourself, or have the right to submit it;
- you license it under the same terms;
- you also grant Marco Pascucci a perpetual, worldwide, irrevocable, royalty-free right to use, change, distribute and relicense it under any terms, including commercial licences.

## Third-party material

- The app has no third-party code dependencies, and we'd like to keep it that way. Please discuss before adding a library.
- Any new image, font, sound or data file must come with its source and licence, which must allow redistribution under the project's terms, including commercial licences.
- Do not copy code from projects whose licence is incompatible with this one.

## Practicalities

- Run the app locally with any static server on `app/` (e.g. `python3 -m http.server -d app 8000`) and open <http://localhost:8000/>.
- Keep offline use working: every new, renamed or removed file in `app/` must be updated in `app/js/files.js`.
- Every new UI string goes through `strings.js`, with all the translations.
- Run the tests: `node --test "tests/**/*.test.mjs"`.
- History stays on the device: no tracking, no analytics, no external requests.
