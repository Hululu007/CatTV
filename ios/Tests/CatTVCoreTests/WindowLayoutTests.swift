import XCTest
import CatTVCore

final class WindowLayoutTests: XCTestCase {
    func testWindowBreakpointsAndPreferences() {
        XCTAssertFalse(WindowLayout(width: 599, height: 900).tablet)
        XCTAssertFalse(WindowLayout(width: 900, height: 519).tablet)
        XCTAssertTrue(WindowLayout(width: 600, height: 520).tablet)
        XCTAssertFalse(WindowLayout(width: 799, height: 600).split)
        XCTAssertTrue(WindowLayout(width: 800, height: 600).split)
        XCTAssertFalse(WindowLayout(width: 1024, height: 768, mode: "phone").tablet)
        XCTAssertEqual(WindowLayout(width: 390, height: 844).columns, 3)
        XCTAssertEqual(WindowLayout(width: 768, height: 1024).columns, 5)
        XCTAssertEqual(WindowLayout(width: 1366, height: 1024).columns, 7)
        XCTAssertEqual(WindowLayout(width: 1366, height: 1024, posters: 4).columns, 4)
        XCTAssertTrue(WindowLayout(width: 800, height: 440, mode: "tablet").split)
        XCTAssertEqual(WindowLayout(width: 600, height: 768).navigationWidth, 360)
    }
}
