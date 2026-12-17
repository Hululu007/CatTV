import Foundation

public extension SourceSite {
    var pluginKind: String {
        guard type == 3 else { return "类型 \(type)" }
        switch URLComponents(string: api)?.path.lowercased().split(separator: ".").last {
        case "js", "mjs": return "JavaScript 脚本"
        case "py": return "Python 脚本"
        default: return api.lowercased().hasPrefix("csp_") ? "CSP 插件" : "Spider 插件"
        }
    }

    var pluginDiagnostic: String {
        let safe = api.range(of: #"^csp_[a-zA-Z0-9_]{1,50}$"#, options: .regularExpression) != nil
        let identifier = safe ? api : pluginKind
        let structure: String
        switch ext {
        case .object(let fields):
            let known = ["api", "url", "host", "baseUrl", "site", "class", "header"].filter { fields[$0] != nil }
            structure = known.isEmpty ? "对象" : "对象（\(known.joined(separator: "、"))）"
        case .string(let text):
            if let url = URL(string: text), ["http", "https"].contains(url.scheme?.lowercased() ?? "") {
                let suffix = url.pathExtension.lowercased()
                structure = ["js", "py", "json", "jar"].contains(suffix) ? "链接（.\(suffix)）" : "链接"
            } else { structure = "文本" }
        case .array: structure = "数组"
        default: structure = "无"
        }
        return "type=\(type) · \(identifier) · ext=\(structure)"
    }

    func endpointCandidates(baseURL: URL?) -> [URL] {
        guard type == 3 else { return [] }
        var candidates = [api]
        var extra = ext
        if case .string(let value) = extra, let json = try? JSONDecoder().decode(JSONValue.self, from: Data(value.utf8)), case .object = json {
            extra = json
        }
        switch extra {
        case .string(let value): candidates.append(value)
        case .object(let values):
            for key in ["api", "url", "baseUrl", "host"] {
                if let value = values[key]?.text { candidates.append(value) }
            }
        default: break
        }
        var seen = Set<URL>()
        return candidates.compactMap { candidate in
            let value = ConfigurationImport.clean(candidate)
            guard value.hasPrefix("/") || value.hasPrefix("./") || value.hasPrefix("../") || value.lowercased().hasPrefix("https://") || value.lowercased().hasPrefix("http://"),
                  let url = try? ConfigurationImport.address(value, relativeTo: baseURL),
                  url.user == nil, url.password == nil, url != baseURL,
                  !["js", "mjs", "py", "jar", "dex", "so", "apk", "zip"].contains(url.pathExtension.lowercased()),
                  seen.insert(url).inserted else { return nil }
            return url
        }
    }

    func directCatalog(baseURL: URL?) -> SourceSite? {
        for candidate in endpointCandidates(baseURL: baseURL) {
            let path = candidate.path.lowercased()
            guard path.range(of: #"(?:^|/)api\.php/provide/vod(?:/|$)"#, options: .regularExpression) != nil else { continue }
            let params = URLComponents(url: candidate, resolvingAgainstBaseURL: false)?.queryItems ?? []
            let xml = path.range(of: #"/at/xml(?:/|$)"#, options: .regularExpression) != nil ||
                params.contains { $0.name.lowercased() == "at" && $0.value?.lowercased() == "xml" }
            var native = self
            native.type = xml ? 0 : 1
            if api != candidate.absoluteString { native.header = nil }
            native.api = candidate.absoluteString
            return native
        }
        return nil
    }
}
