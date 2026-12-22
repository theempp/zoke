import Foundation
import Security

let item: [String:Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: "Zoke HQ Mac",
    kSecAttrAccount as String: "Telegram"
]
if CommandLine.arguments.last == "save" {
    let data = FileHandle.standardInput.readDataToEndOfFile()
    guard !data.isEmpty else { exit(1) }
    let change = [kSecValueData as String: data]
    let status = SecItemUpdate(item as CFDictionary, change as CFDictionary)
    if status == errSecItemNotFound {
        var add = item
        add[kSecValueData as String] = data
        add[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        guard SecItemAdd(add as CFDictionary, nil) == errSecSuccess else { exit(1) }
    } else if status != errSecSuccess { exit(1) }
} else {
    guard CommandLine.arguments.last == "load", isatty(STDOUT_FILENO) == 0 else { exit(1) }
    var query = item
    query[kSecReturnData as String] = true
    var result: CFTypeRef?
    guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
          let data = result as? Data else { exit(1) }
    FileHandle.standardOutput.write(data)
}
