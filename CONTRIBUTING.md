# Contributing

Thanks for helping. Small, focused pull requests are easiest to review.

## Pick an issue

- Start with an issue labelled [good first issue](https://github.com/JayRichh/portfolio2/labels/good%20first%20issue). [help wanted](https://github.com/JayRichh/portfolio2/labels/help%20wanted) issues are a step up.
- Comment on the issue to say you are taking it.
- Each issue names the files, a "Check:" line that tells you when it is done, and a hint.
- Visual changes follow [DESIGN.md](DESIGN.md).

## Run it locally

You need a current Node LTS and npm.

```bash
git clone https://github.com/<you>/portfolio2.git
cd portfolio2
npm ci
npm start          # http://localhost:4200
```

## Before you open a pull request

```bash
npm run build
```

`npm test` does not run yet: see the open issue about the test runner.

## Open the pull request

1. Fork the repo and create a branch from `main`, for example `fix/contact-form-errors`.
2. Commit with a short message that says what changed.
3. Push and open a pull request against `main`. Write `Closes #<issue number>` in the description.
4. Say how you checked it (the issue's "Check:" line), and add a before/after screenshot for anything visible.
