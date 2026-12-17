# Bhaavan Merchant’s website

Run `make serve` with Python 3.7 or later and open [the local preview](http://127.0.0.1:8000/). Only the files in `docs/` are served.

Keep personal email addresses and phone numbers out of the website. Run `make test` before publishing. It scans text in `docs/`, including markup and scripts. Review images and dynamically generated content separately.

GitHub Pages serves `docs/` directly. Edit `index.html` for copy, dates, links, patent records and diagrams, `styles.css` for layout and print styles, and `site.js` for interactive controls. Keep asset links relative. The **Print résumé** button opens the browser print dialog, where visitors can save the public version as a PDF.

## Publish on GitHub Pages

1. Create a public GitHub repository named `bhaavanmerchant.github.io`. Start a fresh Git history in this project directory and push to `main`.
2. Under **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select `main` and **/docs**, then save.
3. Visit [bhaavanmerchant.github.io](https://bhaavanmerchant.github.io/) after deployment.

Run `make test` before each push. Branch deployment does not run the privacy tests automatically.
