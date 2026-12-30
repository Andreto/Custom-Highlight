# Known issues
This is a list of currently known issues in Custom-Highlight. If you have found a bug or a problem that is not listed here or if you think you have a solution to any of the problems then feel free to create an issue in the [Custom-Highlight GitHub repository](https://github.com/Andreto/Custom-Highlight/issues).

### I can't see the selection on a page.
Open the popup on the affected tab to reapply your settings. This also helps with tabs that were open when you installed the extension. Changing the colors or toggling the extension updates eligible pages and frames without a browser restart.

If a site's own selection colors still win, try [Aggressive overwrite](https://andreto.github.io/Custom-Highlight/docs/advanced-options#aggressive-overwrite). Check that your chosen colors are visible against each other. Turning the extension off restores the page's selection styling.

Chrome restricts access to browser and extension pages, the Chrome Web Store and the built-in PDF viewer. On an ordinary page, check the extension's site access and reload the page if the popup reports a connection problem. Some embedded documents, shadow trees and canvas-based editors may use their own highlighting. Custom Highlight doesn't change whether a site allows text selection.