# Screenshot guide

Use the local app with `npm run dev` from the project folder, or the existing Cloud Shell preview. The local demo may show **Local fallback mode**. For a live Gemini capture, use the deployed preview and wait for a successful investigation before capturing its live status.

Use a maximized browser at 100% zoom. Keep the same window size throughout. On Windows, press **Windows + Shift + S**, choose **Rectangular snip**, and drag around the application area. Open the snip notification and save each image as a PNG in `docs/screenshots/`. Keep the app header and sidebar visible and exclude browser tabs and the address bar.

## Capture order

1. **Case inbox** — Select **Inbox** and scroll to the top. Include the hero, status cards and C101 row. Save as `01-case-inbox.png`.
2. **Initial review** — Select **Explore C101 walkthrough**. Before adding anything, capture the conditional Rs 750 recommendation, missing date and **Add Sunday Receipt** button. Save as `02-initial-review.png`.
3. **Decision reversal** — Select **Add Sunday Receipt**, wait for the investigation and toast to finish, then scroll to the top. Capture the before/after comparison and ineligible Rs 0 recommendation. Save as `03-decision-reversal.png`.
4. **Investigation timeline** — In the C101 workspace, select **Timeline** in the tab row below the complaint and merchant response. Scroll until the tool steps and **Human review** controls are visible. Save as `04-investigation-timeline.png`.
5. **Test suite** — Select **Test Suite** in the sidebar. If needed select **Run all tests**, wait for completion and scroll to the top. Capture the passed/failed counts and scenario rows. Save as `05-test-suite.png`.

To repeat C101, return to **Inbox**, open C101 and select **Reset walkthrough**. The README already references the filenames above. Replace the matching PNGs and commit them to update the images on GitHub.
