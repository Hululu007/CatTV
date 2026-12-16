import Foundation

public struct TimedComment: Sendable {
    public let time: Double
    public let mode: Int
    public let color: Int
    public let text: String

    public static func address(_ template: String, name: String, episode: String) throws -> URL {
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~")
        let value = template.trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "{name}", with: name.addingPercentEncoding(withAllowedCharacters: allowed) ?? "")
            .replacingOccurrences(of: "{episode}", with: episode.addingPercentEncoding(withAllowedCharacters: allowed) ?? "")
        guard let url = URL(string: value), ["https", "http"].contains(url.scheme?.lowercased() ?? ""), url.host != nil else { throw SourceError.invalidURL }
        return url
    }

    public static func decode(_ data: Data) throws -> [TimedComment] {
        guard data.count <= 4194304 else { throw SourceError.invalidConfiguration("弹幕文件超过 4 MB") }
        var result: [TimedComment] = []
        if data.first(where: { ![9, 10, 13, 32, 239, 187, 191].contains($0) }) == 60 {
            let reader = CommentXML()
            let parser = XMLParser(data: data)
            parser.delegate = reader
            parser.shouldResolveExternalEntities = false
            guard parser.parse() else { throw SourceError.invalidConfiguration("弹幕 XML 无效或条目过多") }
            result = reader.events
        } else {
            let root = try JSONSerialization.jsonObject(with: data)
            for case let item as [String: Any] in rows(root, depth: 0) ?? [] {
                if let event = parse(item) { result.append(event) }
                guard result.count <= 50000 else { throw SourceError.invalidConfiguration("弹幕条目过多") }
            }
        }
        guard !result.isEmpty else { throw SourceError.invalidConfiguration("没有可用的弹幕") }
        return result.sorted { $0.time < $1.time }
    }

    private static func rows(_ value: Any, depth: Int) -> [Any]? {
        guard depth <= 4 else { return nil }
        if let array = value as? [Any] { return array }
        if let object = value as? [String: Any] {
            for key in ["comments", "list", "data", "danmaku", "danmukus"] {
                if let child = object[key], let list = rows(child, depth: depth + 1) { return list }
            }
        }
        if let str = value as? String, let child = try? JSONSerialization.jsonObject(with: Data(str.utf8)) {
            return rows(child, depth: depth + 1)
        }
        return nil
    }

    fileprivate static func parse(_ item: [String: Any]) -> TimedComment? {
        func field(_ key: String) -> String? { item[key].map { String(describing: $0) } }
        guard let raw = ["m", "text", "content"].compactMap({ item[$0] as? String }).first(where: { !$0.isEmpty }) else { return nil }
        let p = field("p")?.components(separatedBy: ",") ?? []
        let time: Double?
        let mode: Int
        let rgb: String
        if p.count >= 3 {
            time = Double(p[0])
            mode = Int(p[1]) ?? 1
            let short = p.count == 3 || (p.count < 8 && (item["m"] != nil || (Double(p[2]) ?? 0) > 200))
            rgb = short ? p[2] : p[3]
        } else {
            if let progress = field("progress") { time = Double(progress).map { $0 / 1000 } }
            else { time = Double(field("time") ?? "") }
            mode = Int(field("mode") ?? field("type") ?? "") ?? 1
            rgb = field("color") ?? "16777215"
        }
        guard let time, time.isFinite, time >= 0, time < 864000, (1...6).contains(mode) else { return nil }
        let color = rgb.hasPrefix("#") ? Int(rgb.dropFirst(), radix: 16) : Int(rgb)
        return TimedComment(time: time, mode: mode, color: (color ?? 0xffffff) & 0xffffff, text: String(raw.prefix(160)))
    }

    public static func visible(_ events: [TimedComment], at time: Double, duration: Double) -> Range<Int> {
        func upper(_ t: Double) -> Int {
            var low = 0, high = events.count
            while low < high {
                let mid = (low + high) / 2
                if events[mid].time <= t { low = mid + 1 } else { high = mid }
            }
            return low
        }
        let end = upper(time)
        return max(upper(time - max(0, duration)), end - 100)..<end
    }
}

private final class CommentXML: NSObject, XMLParserDelegate {
    var events: [TimedComment] = []
    var parameter: String?
    var body = ""
    func parser(_ parser: XMLParser, didStartElement elementName: String, namespaceURI: String?, qualifiedName qName: String?, attributes attributeDict: [String: String]) {
        if elementName == "d" { parameter = attributeDict["p"]; body = "" }
    }
    func parser(_ parser: XMLParser, foundCharacters string: String) {
        if parameter != nil && body.utf8.count < 1024 { body += string }
    }
    func parser(_ parser: XMLParser, foundCDATA CDATABlock: Data) {
        self.parser(parser, foundCharacters: String(decoding: CDATABlock, as: UTF8.self))
    }
    func parser(_ parser: XMLParser, didEndElement elementName: String, namespaceURI: String?, qualifiedName qName: String?) {
        guard elementName == "d", let p = parameter else { return }
        parameter = nil
        if let event = TimedComment.parse(["p": p, "text": body]) { events.append(event) }
        if events.count > 50000 { parser.abortParsing() }
    }
}
