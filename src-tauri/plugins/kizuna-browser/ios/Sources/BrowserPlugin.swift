// The page Kizuna fetches Cloudflare-protected sites through on iOS (the WKWebView counterpart
// of the desktop app's hidden WebView2 window). The site talks to a real WebKit page with its
// own cookies; when Cloudflare wants a human check, the page is shown as a sheet and the user
// completes it themselves. Nothing here clicks, solves or hides a check.
//
// The page uses the default website data store, so a pass earned here also covers the main UI
// (covers from that site load there too), as on desktop.

import SwiftRs
import Tauri
import UIKit
import WebKit

class UrlArgs: Decodable {
  let url: String
}

class JsArgs: Decodable {
  let js: String
}

class CookieArgs: Decodable {
  let url: String
  let name: String
}

class StatusBarArgs: Decodable {
  let hidden: Bool
}

class PathArgs: Decodable {
  let path: String
}

class ShareArgs: Decodable {
  let url: String
  let title: String?
}

class AppearanceArgs: Decodable {
  /// "light", "dark" or "system"
  let style: String
}

/// The reader hides the status bar while its own bars are hidden (as on Android). iOS asks the
/// root view controller, which Tauri owns, so its class gets a `prefersStatusBarHidden` that
/// reads this flag (installed once, the first time the reader asks).
enum StatusBar {
  static var hidden = false
  private static var installed: Set<String> = []

  static func install(on controller: UIViewController) {
    let cls: AnyClass = type(of: controller)
    let name = NSStringFromClass(cls)
    if installed.contains(name) { return }
    let selector = #selector(getter: UIViewController.prefersStatusBarHidden)
    let block: @convention(block) (AnyObject) -> Bool = { _ in StatusBar.hidden }
    let imp = imp_implementationWithBlock(block)
    let types = "B@:"
    if !class_addMethod(cls, selector, imp, types) {
      // The class already overrides it: replace that override.
      class_replaceMethod(cls, selector, imp, types)
    }
    installed.insert(name)
  }
}

/// The sheet's content: hosts the page, reports when the user closes it.
class SheetController: UIViewController, UIAdaptivePresentationControllerDelegate {
  var onUserClose: (() -> Void)?

  @objc func closeTapped() {
    dismiss(animated: true) { [weak self] in self?.onUserClose?() }
  }

  // Swipe-down dismissal.
  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    onUserClose?()
  }
}

class BrowserPlugin: Plugin {
  private var page: WKWebView?
  private var sheet: UINavigationController?
  private var closedByUser = false

  /// The app's own web view. With viewport-fit=cover the page lays itself out under the status
  /// bar and home indicator (env(safe-area-inset-*)), so the scroll view mustn't inset it again:
  /// on iOS 17 that left the page short of the screen, the window's splash-pink background
  /// showing below it. Capacitor's default too.
  override func load(webview: WKWebView) {
    webview.scrollView.contentInsetAdjustmentBehavior = .never
  }

  private func keyWindow() -> UIWindow? {
    let windows = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
    return windows.first { $0.isKeyWindow } ?? windows.first
  }

  private func topController() -> UIViewController? {
    var top = keyWindow()?.rootViewController
    while let presented = top?.presentedViewController { top = presented }
    return top
  }

  /// Keeps the page in the window (so it keeps loading and running scripts) but behind the app.
  private func park(_ p: WKWebView) {
    guard let w = keyWindow() else { return }
    p.removeFromSuperview()
    p.isUserInteractionEnabled = false
    p.frame = w.bounds
    p.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    w.insertSubview(p, at: 0)
  }

  private func ensurePage() -> WKWebView {
    if let p = page { return p }
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .default()
    // Safari's own "Request Desktop Website", for this page only: source plugins are written
    // against the sites' desktop pages (what Kizuna Desktop's WebView2 gets). Sites that move
    // a desktop browser to another origin (m.webnovel.com -> www) are followed in browser.rs.
    config.defaultWebpagePreferences.preferredContentMode = .desktop
    let p = WKWebView(frame: keyWindow()?.bounds ?? UIScreen.main.bounds, configuration: config)
    page = p
    park(p)
    return p
  }

  private func userClosed() {
    closedByUser = true
    sheet = nil
    if let p = page { park(p) }
  }

  @objc public func navigate(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(UrlArgs.self)
    guard let url = URL(string: args.url) else {
      invoke.reject("bad url \(args.url)")
      return
    }
    DispatchQueue.main.async { [self] in
      ensurePage().load(URLRequest(url: url))
      invoke.resolve()
    }
  }

  @objc public func eval(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(JsArgs.self)
    DispatchQueue.main.async { [self] in
      ensurePage().evaluateJavaScript(args.js) { result, error in
        if let error = error {
          invoke.reject(error.localizedDescription)
        } else if let text = result as? String {
          invoke.resolve(["result": text])
        } else {
          invoke.resolve([String: Any]())
        }
      }
    }
  }

  @objc public func show(_ invoke: Invoke) {
    DispatchQueue.main.async { [self] in
      if sheet != nil {
        invoke.resolve()
        return
      }
      let p = ensurePage()
      closedByUser = false

      let content = SheetController()
      content.title = "Verify you're human"
      content.navigationItem.rightBarButtonItem = UIBarButtonItem(
        barButtonSystemItem: .close, target: content, action: #selector(SheetController.closeTapped))
      content.onUserClose = { [weak self] in self?.userClosed() }

      p.removeFromSuperview()
      p.isUserInteractionEnabled = true
      p.frame = content.view.bounds
      p.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      content.view.addSubview(p)

      let nav = UINavigationController(rootViewController: content)
      nav.presentationController?.delegate = content
      sheet = nav
      topController()?.present(nav, animated: true)
      invoke.resolve()
    }
  }

  @objc public func hide(_ invoke: Invoke) {
    DispatchQueue.main.async { [self] in
      guard let s = sheet else {
        invoke.resolve()
        return
      }
      sheet = nil
      s.dismiss(animated: true) { [weak self] in
        if let p = self?.page { self?.park(p) }
      }
      invoke.resolve()
    }
  }

  @objc public func status(_ invoke: Invoke) {
    DispatchQueue.main.async { [self] in
      invoke.resolve(["open": sheet != nil, "closedByUser": closedByUser])
    }
  }

  @objc public func statusBar(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(StatusBarArgs.self)
    DispatchQueue.main.async { [self] in
      guard let root = keyWindow()?.rootViewController else {
        invoke.resolve()
        return
      }
      StatusBar.install(on: root)
      StatusBar.hidden = args.hidden
      UIView.animate(withDuration: 0.2) { root.setNeedsStatusBarAppearanceUpdate() }
      invoke.resolve()
    }
  }

  /// Keeps a folder (and everything in it) out of iCloud/device backups: downloaded chapters can
  /// be fetched again, and Apple asks apps not to back up re-downloadable data.
  @objc public func excludeFromBackup(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(PathArgs.self)
    var url = URL(fileURLWithPath: args.path, isDirectory: true)
    do {
      try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try url.setResourceValues(values)
      invoke.resolve()
    } catch {
      invoke.reject(error.localizedDescription)
    }
  }

  /// The system share sheet for a link (Messages, copy, AirDrop, ...).
  @objc public func share(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(ShareArgs.self)
    DispatchQueue.main.async { [self] in
      guard let url = URL(string: args.url), var top = keyWindow()?.rootViewController else {
        invoke.reject("Nothing to share")
        return
      }
      while let presented = top.presentedViewController { top = presented }
      var items: [Any] = [url]
      if let title = args.title, !title.isEmpty { items.insert(title, at: 0) }
      let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
      // iPad shows it as a popover, which needs an anchor (or UIKit throws).
      if let pop = sheet.popoverPresentationController {
        pop.sourceView = top.view
        pop.sourceRect = CGRect(x: top.view.bounds.maxX - 40, y: top.view.safeAreaInsets.top + 24, width: 1, height: 1)
        pop.permittedArrowDirections = [.up]
      }
      top.present(sheet, animated: true)
      invoke.resolve()
    }
  }

  /// The app's Light/Dark choice for native UI: status bar text, the verification sheet, pickers.
  /// "system" follows the phone's own setting.
  @objc public func appearance(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(AppearanceArgs.self)
    DispatchQueue.main.async {
      let style: UIUserInterfaceStyle = args.style == "dark" ? .dark : args.style == "light" ? .light : .unspecified
      for scene in UIApplication.shared.connectedScenes {
        (scene as? UIWindowScene)?.windows.forEach { $0.overrideUserInterfaceStyle = style }
      }
      invoke.resolve()
    }
  }

  @objc public func cookie(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(CookieArgs.self)
    let host = URL(string: args.url)?.host ?? ""
    DispatchQueue.main.async {
      WKWebsiteDataStore.default().httpCookieStore.getAllCookies { cookies in
        let match = cookies.first { c in
          let domain = c.domain.hasPrefix(".") ? String(c.domain.dropFirst()) : c.domain
          return c.name == args.name && (host == domain || host.hasSuffix("." + domain))
        }
        if let m = match {
          invoke.resolve(["value": m.value])
        } else {
          invoke.resolve([String: Any]())
        }
      }
    }
  }
}

@_cdecl("init_plugin_kizuna_browser")
public func initPlugin() -> Plugin {
  return BrowserPlugin()
}

/// Debug builds only (Rust calls this from `breadcrumb`): startup steps drawn on screen, in a
/// window of their own above everything, so a screenshot shows how far the launch got where no
/// log is visible (Appetize's Debug Logs stay empty for this app). Touches pass through, and it
/// goes away a few seconds after the UI has loaded.
final class StartupOverlay {
  static let shared = StartupOverlay()
  private var lines: [String] = []
  private var window: UIWindow?
  private var label: UILabel?
  private var started: Date?
  private var retrying = false

  func add(_ text: String) {
    let start = started ?? Date()
    started = start
    let line = text.count > 90 ? String(text.prefix(87)) + "..." : text
    lines.append(String(format: "%5.1fs ", Date().timeIntervalSince(start)) + line)
    if lines.count > 14 { lines.removeFirst(lines.count - 14) }
    show()
    if text.contains("ui: settings loaded") {
      DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [self] in
        window?.isHidden = true
        window = nil
        label = nil
      }
    }
  }

  private func show() {
    if window == nil {
      guard
        let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first
      else {
        // No scene yet (the very first steps run before UIKit has one): try again shortly.
        if !retrying {
          retrying = true
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [self] in
            retrying = false
            show()
          }
        }
        return
      }
      let w = UIWindow(windowScene: scene)
      w.windowLevel = .alert + 1
      w.isUserInteractionEnabled = false
      w.backgroundColor = .clear
      let vc = UIViewController()
      vc.view.backgroundColor = .clear
      w.rootViewController = vc
      let l = UILabel()
      l.numberOfLines = 0
      l.font = .monospacedSystemFont(ofSize: 10, weight: .regular)
      l.textColor = .white
      l.backgroundColor = UIColor.black.withAlphaComponent(0.65)
      l.translatesAutoresizingMaskIntoConstraints = false
      vc.view.addSubview(l)
      let guide = vc.view.safeAreaLayoutGuide
      NSLayoutConstraint.activate([
        l.leadingAnchor.constraint(equalTo: guide.leadingAnchor, constant: 8),
        l.trailingAnchor.constraint(equalTo: guide.trailingAnchor, constant: -8),
        l.bottomAnchor.constraint(equalTo: guide.bottomAnchor, constant: -8),
      ])
      w.isHidden = false
      window = w
      label = l
    }
    label?.text = lines.joined(separator: "\n")
  }
}

@_cdecl("kizuna_startup_overlay")
public func startupOverlay(_ message: UnsafePointer<CChar>) {
  let text = String(cString: message)
  DispatchQueue.main.async { StartupOverlay.shared.add(text) }
}
