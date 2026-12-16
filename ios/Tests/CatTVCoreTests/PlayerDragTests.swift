import XCTest
import CatTVCore

final class PlayerDragTests: XCTestCase {
    func testPlayerRegionsAndBounds() {
        XCTAssertEqual(PlayerDrag(startX: 99, width: 200, dx: 1, dy: -20), .brightness)
        XCTAssertEqual(PlayerDrag(startX: 100, width: 200, dx: 1, dy: 20), .volume)
        XCTAssertEqual(PlayerDrag(startX: 150, width: 200, dx: -20, dy: 1), .seek)
        XCTAssertEqual(PlayerDrag.volume.level(initial: 0.5, dy: -25, height: 100), 0.75)
        XCTAssertEqual(PlayerDrag.volume.level(initial: 0.5, dy: 80, height: 100), 0)
        XCTAssertEqual(PlayerDrag.brightness.level(initial: 0.5, dy: 80, height: 100), 0.01)
        XCTAssertEqual(PlayerDrag.brightness.level(initial: 0.5, dy: -80, height: 100), 1)
        XCTAssertEqual(PlayerDrag.volume.level(initial: 0.5, dy: 30, height: 0), 0.5)
    }
}
