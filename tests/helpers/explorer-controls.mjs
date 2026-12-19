// Secondary display controls are disclosed explicitly, as in the reader UI.
export async function openDisplayOptions(page) {
  const options = page.locator(".explorer-display-options");
  if (!(await options.evaluate((element) => element.open)))
    await options.locator("summary").click();
  return page;
}

export async function closeDisplayOptions(page) {
  const options = page.locator(".explorer-display-options");
  if (await options.evaluate((element) => element.open))
    await options.locator("summary").click();
}
