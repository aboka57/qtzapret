import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

async def main():
  async with async_playwright() as p:
    browser = await p.chromium.launch(headless=True)
    page = await browser.new_page(viewport={"width": 1280, "height": 1800})
    await page.goto('http://localhost:8080/', wait_until='networkidle')
    await page.locator('body').screenshot(path='.lovable/design-context/home.png')
    print('captured', page.url)
    await browser.close()
asyncio.run(main())
