"""What the checks report, in the same form as in the Node part."""


def finding(code, severity, text, detail, line=None, page=0):
    result = {"code": code, "severity": severity, "page": page, "text": text, "detail": detail}
    if line:
        result["line"] = line
    return result


def block(code, text, detail, line=None, page=0):
    return finding(code, "block", text, detail, line, page)


def warn(code, text, detail, line=None, page=0):
    return finding(code, "warn", text, detail, line, page)
