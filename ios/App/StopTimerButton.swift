import SwiftUI
import CatTVCore

struct StopTimerButton: View {
    @EnvironmentObject private var playback: PlaybackModel
    @State private var showing = false

    var body: some View {
        Button { showing = true } label: {
            Label(playback.stopDeadline == nil ? "定时退出" : "定时已开启", systemImage: "timer")
        }
        .accessibilityLabel(playback.stopDeadline == nil ? "定时退出" : "定时已开启")
        .sheet(isPresented: $showing) {
            TimerPanel().foregroundStyle(.primary)
                .presentationDetents([.medium, .large])
                .presentationDragIndicator(.visible)
        }
    }
}

struct TimerPanel: View {
    @EnvironmentObject private var playback: PlaybackModel
    @Environment(\.dismiss) private var dismiss
    @State private var input = "30"
    private var valid: Bool { (1...1440).contains(Int(input) ?? 0) }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 12) {
                    TimelineView(.periodic(from: .now, by: 1)) { context in
                        if let deadline = playback.stopDeadline {
                            let seconds = deadline.remaining()
                            let end = context.date.addingTimeInterval(Double(seconds))
                            Text("剩余 \(seconds / 60)分\(String(format: "%02d", seconds % 60))秒 · \(end, style: .time) 停止播放")
                                .monospacedDigit().accessibilityIdentifier("timer-countdown")
                        } else { Text("定时未开启") }
                    }
                    .padding(10).frame(maxWidth: .infinity)
                    .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 16))
                    HStack(spacing: 8) {
                        ForEach([15, 30, 60, 90], id: \.self) { preset in
                            Button { input = String(preset) } label: {
                                Text(String(preset)).frame(maxWidth: .infinity)
                            }.buttonStyle(CatalogChipStyle(selected: Int(input) == preset))
                            .accessibilityIdentifier("timer-preset-\(preset)")
                        }
                    }
                    TextField("自定义分钟（1–1440）", text: $input)
                        .textFieldStyle(.roundedBorder).keyboardType(.numberPad)
                        .accessibilityIdentifier("timer-minutes")
                        .onChange(of: input) { input = String($0.filter { $0.isASCII && $0.isNumber }.prefix(4)) }
                    if !valid && !input.isEmpty { Text("请输入 1–1440 分钟").foregroundStyle(.red) }
                    Button {
                        guard valid, let value = Int(input) else { return }
                        playback.setStopTimer(minutes: value)
                        dismiss()
                    } label: { Text("开启 / 修改").frame(maxWidth: .infinity, minHeight: 38) }
                    .buttonStyle(.borderedProminent).disabled(!valid)
                    Button("取消定时") { playback.setStopTimer(minutes: nil); dismiss() }
                        .disabled(playback.stopDeadline == nil)
                }.frame(maxWidth: 400).padding(.horizontal, 24).frame(maxWidth: .infinity)
            }
            .scrollDismissesKeyboard(.interactively)
            .navigationTitle("定时退出").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("关闭") { dismiss() } } }
        }
    }
}
