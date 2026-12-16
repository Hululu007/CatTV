import XCTest
import CatTVCore

final class PlaybackDeadlineTests: XCTestCase {
    func testBoundsAndCountdown() throws {
        XCTAssertNil(PlaybackDeadline(minutes: 0))
        XCTAssertNil(PlaybackDeadline(minutes: 1441))
        let start = ContinuousClock.now
        let timer = try XCTUnwrap(PlaybackDeadline(minutes: 1, now: start))
        XCTAssertEqual(timer.remaining(at: start), 60)
        XCTAssertEqual(timer.remaining(at: start.advanced(by: .milliseconds(59999))), 1)
        XCTAssertEqual(timer.remaining(at: timer.end), 0)
        XCTAssertEqual(timer.remaining(at: timer.end.advanced(by: .seconds(1))), 0)
        XCTAssertEqual(PlaybackDeadline(minutes: 1440, now: start)?.remaining(at: start), 86400)
    }
}
