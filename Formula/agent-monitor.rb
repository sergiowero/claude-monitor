class AgentMonitor < Formula
  desc "Monitor all Claude Code activity with SQLite storage and terminal UI"
  homepage "https://github.com/sergiowero/claude-monitor"
  version "0.1.0"
  license "MIT"

  on_macos do
    if Hardware::CPU.arm?
      url "https://github.com/sergiowero/claude-monitor/releases/download/v0.1.0/agent-monitor-darwin-arm64.tar.gz"
      sha256 "PLACEHOLDER"
    else
      url "https://github.com/sergiowero/claude-monitor/releases/download/v0.1.0/agent-monitor-darwin-x64.tar.gz"
      sha256 "PLACEHOLDER"
    end
  end

  on_linux do
    if Hardware::CPU.arm?
      url "https://github.com/sergiowero/claude-monitor/releases/download/v0.1.0/agent-monitor-linux-arm64.tar.gz"
      sha256 "PLACEHOLDER"
    else
      url "https://github.com/sergiowero/claude-monitor/releases/download/v0.1.0/agent-monitor-linux-x64.tar.gz"
      sha256 "PLACEHOLDER"
    end
  end

  def install
    bin.install "agent-monitor"
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/agent-monitor --version", 2)
  end
end
