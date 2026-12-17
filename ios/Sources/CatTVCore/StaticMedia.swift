import Foundation

public enum StaticMedia {
    public static func source(in html: String, page: URL) -> URL? {
        guard let expression = try? NSRegularExpression(pattern: #"<(?:video|audio|source)\b[^<>]*?\ssrc\s*=\s*["']([^"'<>]+)["']"#, options: .caseInsensitive) else { return nil }
        for match in expression.matches(in: html, range: NSRange(html.startIndex..., in: html)) {
            guard let range = Range(match.range(at: 1), in: html) else { continue }
            let value = String(html[range]).replacingOccurrences(of: "&amp;", with: "&")
            guard let url = URL(string: value, relativeTo: page)?.absoluteURL,
                  url.scheme == page.scheme, url.host == page.host, url.port == page.port,
                  url.user == nil, url.password == nil,
                  ["m3u8", "mp4", "mov", "m4v", "mp3", "m4a", "aac"].contains(url.pathExtension.lowercased()) else { continue }
            return url
        }
        return nil
    }

    public static func fallback(_ resource: ResolvedPlayback) async throws -> ResolvedPlayback? {
        guard resource.headers.isEmpty else { return nil }
        var request = URLRequest(url: resource.url, timeoutInterval: 10)
        request.httpShouldHandleCookies = false
        let (bytes, response) = try await URLSession.shared.bytes(for: request)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200,
              http.mimeType == "text/html", http.url == resource.url,
              http.value(forHTTPHeaderField: "Set-Cookie") == nil else { return nil }
        var data = Data()
        for try await byte in bytes {
            guard data.count < 524288 else { return nil }
            data.append(byte)
        }
        guard let url = source(in: String(decoding: data, as: UTF8.self), page: resource.url) else { return nil }
        return ResolvedPlayback(url: url, headers: ["Referer": resource.url.absoluteString])
    }
}
