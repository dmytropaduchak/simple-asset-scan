# simple-asset-scan

Warn when images or CSS assets are added in a PR but not referenced in code or docs.

## Usage

```yaml
name: Simple Asset Scan
on:
  pull_request:

permissions:
  contents: read
  pull-requests: write

jobs:
  simple-asset-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dmytropaduchak/simple-asset-scan@v0.1.0
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

## Develop

```bash
npm install && npm run build
```
