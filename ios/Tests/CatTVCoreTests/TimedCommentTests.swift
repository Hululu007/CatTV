import XCTest
import Foundation
import CatTVCore

final class TimedCommentTests: XCTestCase {
    func testXMLAndSeeking() throws {
        let xml = #"<i><d p="5,4,25,255,0,0,0,0">晚</d><d p="1,1,25,16777215,0,0,0,0">A&amp;B</d></i>"#
        let events = try TimedComment.decode(Data(xml.utf8))
        XCTAssertEqual(events.map(\.text), ["A&B", "晚"])
        XCTAssertEqual(events[1].color, 255)
        XCTAssertEqual(TimedComment.visible(events, at: 5, duration: 4), 1..<2)
        XCTAssertEqual(TimedComment.visible(events, at: 0, duration: 4), 0..<0)
        XCTAssertEqual(TimedComment.visible(events, at: 2, duration: 4), 0..<1)
    }
    func testAndroidJSON() throws {
        let json = ##"{"data":{"comments":[{"m":"a","p":"2.5,1,65280,0"},{"text":"b","progress":1000,"mode":5,"color":"#ff0000"},{"time":-1,"content":"c"}]}}"##
        let events = try TimedComment.decode(Data(json.utf8))
        XCTAssertEqual(events.map(\.time), [1, 2.5])
        XCTAssertEqual(events.map(\.color), [0xff0000, 65280])
        XCTAssertEqual(events.map(\.mode), [5, 1])
        XCTAssertThrowsError(try TimedComment.decode(Data("[]".utf8)))
        XCTAssertThrowsError(try TimedComment.decode(Data(count: 4194305)))
    }
    func testTemplate() throws {
        let url = try TimedComment.address("https://example.invalid/{name}?ep={episode}", name: "A/B", episode: "1 & 2")
        XCTAssertEqual(url.absoluteString, "https://example.invalid/A%2FB?ep=1%20%26%202")
        XCTAssertThrowsError(try TimedComment.address("file:///tmp/a", name: "", episode: ""))
    }
    func testPublicSegmentsOnly() throws {
        let url = try XCTUnwrap(URL(string: "https://example.invalid/a.ts"))
        var request = URLRequest(url: url)
        XCTAssertTrue(SegmentCache.eligible(request))
        request.setValue("bytes=1-2", forHTTPHeaderField: "Range")
        XCTAssertFalse(SegmentCache.eligible(request))
        for path in ["a.ts?token=abc", "key.bin", "index.m3u8"] {
            let address = try XCTUnwrap(URL(string: "https://example.invalid/" + path))
            XCTAssertFalse(SegmentCache.eligible(URLRequest(url: address)))
        }
        for policy in ["public", "no-store", "private", "no-cache"] {
            let response = try XCTUnwrap(HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": "video/mp2t", "Cache-Control": policy]))
            XCTAssertEqual(SegmentCache.accepts(response), policy == "public")
        }
    }
}
