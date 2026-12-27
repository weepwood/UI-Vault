import re

from playwright.async_api import expect


# Initial board dimensions, including rows with unequal lengths on the hex board.
GRID_ROWS = {
    "breakout-lab": [20]*28, "paddle-ball-lab": [20]*24, "falling-blocks-lab": [10]*20,
    "snake-lab": [20]*20, "sokoban-lab": [6]*5, "number-merge-lab": [4]*4,
    "chess-lab": [8]*8, "connect-four-lab": [7]*6, "gomoku-lab": [15]*15,
    "go-game-lab": [9]*9, "minesweeper-lab": [9]*9,
    "hex-minesweeper-lab": [4,5,6,7,6,5,4],
    "sudoku-lab": [9]*9, "sudoku-race-lab": [9]*9,
    "sliding-puzzle-lab": [4]*4, "whack-mole-lab": [3]*3,
    "link-match-lab": [8]*6, "memory-match-lab": [4]*3,
    "guitar-practice-lab": [0]+[6]*6,
    "nonogram-lab": [0]+[5]*5, "nonogram-race-lab": [0]+[5]*5,
}


async def verify_grid(frame, asset_id):
    """Use real focus and cell positions, including after DOM updates."""
    grid = frame.get_by_role("grid")
    expected = GRID_ROWS[asset_id]
    await expect(grid.get_by_role("row")).to_have_count(len(expected))
    rows = await grid.evaluate("""grid=>Array.from(grid.querySelectorAll('[role=row]'),row=>
      row.querySelectorAll(':scope > [role=gridcell]').length)""")
    assert rows == expected, (asset_id, rows)
    assert await grid.evaluate("""grid=>[grid,...grid.querySelectorAll('*')]
        .filter(el=>el.tabIndex===0&&!el.disabled).length===1""")
    if await grid.get_attribute("tabindex") == "0":
        await grid.press("ArrowLeft")
        await expect(grid).to_be_focused()
        return

    stop = grid.locator('[tabindex="0"]')
    await expect(stop).to_have_count(1)
    before = await stop.bounding_box()
    key = await stop.evaluate("""el=>el.closest('[role=gridcell]').nextElementSibling?'ArrowRight':'ArrowLeft'""")
    await stop.press(key)
    await expect(stop).to_be_focused()
    after = await stop.bounding_box()
    assert before and after
    assert (after["x"]-before["x"])*(1 if key == "ArrowRight" else -1) > 1, (key,before,after)
    await stop.press("ArrowLeft" if key == "ArrowRight" else "ArrowRight")
    await expect(stop).to_be_focused()
    returned = await stop.bounding_box()
    assert returned and abs(returned["x"]-before["x"])<1
    if asset_id == "whack-mole-lab":
        await frame.locator("#start").click()
        await stop.focus()
        await stop.evaluate("e=>window.heldHole=e")
        await frame.evaluate("advanceTimer(1500)")
        assert await stop.evaluate("e=>e===window.heldHole&&e===document.activeElement")
    elif asset_id in {"minesweeper-lab", "hex-minesweeper-lab"}:
        await stop.press("f")
        await expect(stop).to_be_focused()
        await expect(stop).to_have_attribute("aria-label", re.compile("旗"))
    elif asset_id in {"chess-lab", "go-game-lab", "gomoku-lab", "connect-four-lab"}:
        await stop.press("Enter")
        await expect(stop).to_be_focused()


async def verify_stroke_paths(frame, asset_id):
    board = frame.locator('#board[role="group"]')
    nodes = board.get_by_role("button")
    await board.press("Tab")
    await expect(nodes.first).to_be_focused()
    await nodes.first.press("Shift+Tab")
    await expect(board).to_be_focused()
    if asset_id == "two-way-stroke-lab":
        head = await board.get_attribute("aria-label")
        await board.press("x")
        assert head != await board.get_attribute("aria-label")
        await board.press("x")
        await expect(board).to_have_attribute("aria-label", head)
    await nodes.first.press("Enter")
    await expect(nodes.first).to_be_focused()
    await nodes.last.press("Tab")
    assert not await board.evaluate("e=>e.contains(document.activeElement)")


async def verify_nonogram(frame, asset_id):
    board = frame.get_by_role("grid")
    cells = board.get_by_role("gridcell")
    cols = await board.get_by_role("rowheader").count()
    assert cols > 0
    await expect(board.get_by_role("columnheader")).to_have_count(cols+1)
    await expect(cells).to_have_count(cols**2)
    await cells.first.press("ArrowRight")
    await expect(cells.nth(1)).to_be_focused()
    await cells.last.hover()
    await expect(cells.nth(1)).to_be_focused()
    await cells.nth(1).press("Home")
    await expect(cells.first).to_be_focused()
    await cells.first.press("ArrowDown")
    await expect(cells.nth(cols)).to_be_focused()
    await cells.nth(cols).press("Enter")
    await expect(cells.nth(cols)).to_be_focused()
    await expect(board.locator('button[tabindex="0"]')).to_have_count(1)
    await cells.nth(1).click()
    assert await frame.evaluate("state.focusIdx===1")


async def verify_link_match(frame, asset_id):
    board = frame.get_by_role("grid")
    cells = board.get_by_role("gridcell")
    await cells.first.press("ArrowRight")
    await expect(cells.nth(1)).to_be_focused()
    await cells.nth(1).press("Enter")
    await expect(cells.nth(1)).to_be_focused()
    await expect(cells.nth(1)).to_have_attribute("aria-selected", "true")
    await cells.nth(1).press("ArrowDown")
    await expect(cells.nth(9)).to_be_focused()
    await expect(board.locator('[tabindex="0"]')).to_have_count(1)


async def verify_memory_match(frame, asset_id):
    board = frame.get_by_role("grid")
    cells = board.get_by_role("gridcell")
    await cells.first.press("ArrowRight")
    await expect(cells.nth(1)).to_be_focused()
    await cells.nth(1).press("Home")
    await expect(cells.first).to_be_focused()
    mate = await frame.evaluate("state.deck.findIndex((card,i)=>i>0&&card.symbol===state.deck[0].symbol)")
    assert mate > 0
    await cells.first.press("Enter")
    await cells.nth(mate).press("Enter")
    await expect(cells.first).to_be_disabled()
    await expect(cells.nth(mate)).to_be_disabled()
    live = board.locator('[tabindex="0"]')
    await expect(live).to_have_count(1)
    await expect(live).to_be_enabled()
    await expect(live).to_be_focused()


async def verify_guitar_practice(frame, asset_id):
    board = frame.locator("#fretboard")
    await expect(board.get_by_role("row")).to_have_count(7)
    await expect(board.get_by_role("gridcell")).to_have_count(36)
    await board.locator(".marker").first.press("ArrowRight")
    target = board.locator('[data-r="0"][data-c="1"]')
    await expect(target).to_be_focused()
    await target.press("Enter")
    await expect(target).to_have_attribute("aria-pressed", "true")
    await expect(target).to_be_focused()
    await target.press("ArrowDown")
    await expect(board.locator('[data-r="1"][data-c="1"]')).to_be_focused()
    await expect(board.locator('[tabindex="0"]')).to_have_count(1)
