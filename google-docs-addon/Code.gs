/**
 * No Fear AI: Reference Check cho Google Docs.
 * Chỉ ĐỌC danh sách tài liệu tham khảo của tài liệu đang mở, không sửa gì trong bài.
 * Hướng dẫn cài: google-docs-addon/README.md
 *
 * @OnlyCurrentDoc
 */

// Tên mục mở đầu danh sách nguồn, có thể kèm số mục ("7. References")
var LIST_HEADING =
  /^(?:\d+\.?\s*)?(?:references?|(?:list of references)|(?:reference list)|bibliography|works cited|literature cited|sources|(?:danh mục )?tài liệu tham khảo)\s*:?$/i;
var APPENDIX = /^(?:appendix|appendices|phụ lục)\b/i;
// Dòng nối tiếp của trích dẫn phía trên (người viết bấm Shift+Enter giữa một trích dẫn)
var CONTINUATION = /^(?:\p{Ll}|https?:|doi:|10\.\d{4,9}\/|&|\(|\d{1,4}[-–(:,])/u;
// Họ bắt đầu bằng chữ thường ("van der Berg, J.") là trích dẫn mới, không phải dòng nối tiếp
var LOWERCASE_SURNAME = /^(?:(?:van|von|de|der|den|da|di|du|le|la)\s+)+\p{Lu}[\p{L}'’-]+,/u;
var MIN_LENGTH = 15;

function onOpen() {
  DocumentApp.getUi()
    .createMenu('No Fear AI')
    .addItem('Reference Check', 'showSidebar')
    .addToUi();
}

function onInstall() {
  onOpen();
}

function showSidebar() {
  var page = HtmlService.createTemplateFromFile('Sidebar');
  page.locale = /^vi/i.test(Session.getActiveUserLocale() || '') ? 'vi' : 'en';
  DocumentApp.getUi().showSidebar(page.evaluate().setTitle('Reference Check · No Fear AI'));
}

/**
 * Thanh bên gọi hàm này. mode: 'list' = tìm mục References trong bài; 'selection' = đoạn đang bôi đen.
 * Trả về { found, items: [{ text, at }] }; "at" là vị trí đoạn văn, dùng cho showReference().
 */
function getReferences(mode) {
  var tab = DocumentApp.getActiveDocument().getActiveTab().asDocumentTab();
  var paragraphs = readParagraphs_(tab.getBody());
  var chosen = mode === 'selection' ? selectedParagraphs_(tab.getBody(), paragraphs) : listParagraphs_(paragraphs);
  if (!chosen) return { found: false, items: [] };
  return { found: true, items: referenceItems_(chosen, listParagraphs_(paragraphs) || []) };
}

/**
 * Cả bài, để thanh bên so trích dẫn trong bài với danh sách nguồn. Chỉ trả về cho thanh bên trong Google Docs;
 * thanh bên không gửi phần này đi đâu.
 * Trả về { found, items, body: [{ text, at }] }; chú thích cuối trang có at = -1.
 */
function getEssay() {
  var tab = DocumentApp.getActiveDocument().getActiveTab().asDocumentTab();
  var body = tab.getBody();
  var list = listParagraphs_(readParagraphs_(body));
  if (!list) return { found: false, items: [], body: [] };
  var inList = {};
  list.forEach(function (p) {
    inList[p.at] = true;
  });
  var essay = readParagraphs_(body, true).filter(function (p) {
    return p.text.trim() && !inList[p.at] && !LIST_HEADING.test(p.text.trim());
  });
  (tab.getFootnotes() || []).forEach(function (note) {
    // Chú thích đã bị xoá khỏi bài vẫn có thể nằm trong danh sách này, và không còn nội dung
    var contents = note.getFootnoteContents();
    if (contents) essay.push({ at: -1, text: contents.getText() });
  });
  return {
    found: true,
    items: referenceItems_(list, list),
    body: essay.map(function (p) {
      return { text: p.text, at: p.at };
    })
  };
}

/** Bôi đen đúng một trích dẫn trong bài. Trả về false nếu bài đã đổi. */
function showCitation(at, text) {
  var doc = DocumentApp.getActiveDocument();
  var tab = doc.getActiveTab().asDocumentTab();
  var body = tab.getBody();
  var places = readParagraphs_(body, true).filter(function (p) {
    return p.text.indexOf(text) >= 0;
  });
  if (!places.length) return false;
  places.sort(function (a, b) {
    return Math.abs(a.at - at) - Math.abs(b.at - at);
  });
  var element = body.getChild(places[0].at);
  var pattern = text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  var hit = (element.getType() === DocumentApp.ElementType.TABLE ? element.asTable() : element).findText(pattern);
  var range = tab.newRange();
  if (hit) range.addElement(hit.getElement(), hit.getStartOffset(), hit.getEndOffsetInclusive());
  else range.addElement(element);
  doc.setSelection(range.build());
  return true;
}

/** Bôi đen đoạn văn chứa trích dẫn để người dùng thấy nó nằm ở đâu. Trả về false nếu bài đã đổi. */
function showReference(at, text) {
  var doc = DocumentApp.getActiveDocument();
  var tab = doc.getActiveTab().asDocumentTab();
  var body = tab.getBody();
  var match = readParagraphs_(body).filter(function (p) {
    return splitSoftBreaks_(p.text).indexOf(text) >= 0;
  });
  if (!match.length) return false;
  // Trích dẫn trùng nhau thì lấy đoạn gần vị trí cũ nhất
  match.sort(function (a, b) {
    return Math.abs(a.at - at) - Math.abs(b.at - at);
  });
  doc.setSelection(tab.newRange().addElement(body.getChild(match[0].at)).build());
  return true;
}

// ---------- Hàm phụ (tên kết thúc bằng _ thì thanh bên không gọi được) ----------

// Mỗi trích dẫn một mục. inList = nằm dưới mục References: thanh bên dựa vào đó để không gửi nhầm đoạn văn trong bài.
function referenceItems_(chosen, list) {
  var inList = {};
  list.forEach(function (p) {
    inList[p.at] = true;
  });
  var items = [];
  chosen.forEach(function (p) {
    splitSoftBreaks_(p.text).forEach(function (text) {
      if (text.length >= MIN_LENGTH && !LIST_HEADING.test(text)) items.push({ text: text, at: p.at, inList: !!inList[p.at] });
    });
  });
  return items;
}

// tables = true: lấy cả chữ trong bảng (bài viết hay có trích dẫn trong bảng)
function readParagraphs_(body, tables) {
  var out = [];
  for (var i = 0; i < body.getNumChildren(); i++) {
    var child = body.getChild(i);
    var type = child.getType();
    if (type === DocumentApp.ElementType.PARAGRAPH) {
      out.push({ at: i, text: textOf_(child.asParagraph()), level: headingLevel_(child.asParagraph()) });
    } else if (type === DocumentApp.ElementType.LIST_ITEM) {
      out.push({ at: i, text: textOf_(child.asListItem()), level: headingLevel_(child.asListItem()) });
    } else if (tables && type === DocumentApp.ElementType.TABLE) {
      out.push({ at: i, text: child.asTable().getText(), level: 0 });
    }
  }
  return out;
}

// getText() bỏ qua "smart chip" (link được Google Docs đổi thành thẻ), nên phải lấy riêng địa chỉ link
function textOf_(paragraph) {
  var text = '';
  for (var i = 0; i < paragraph.getNumChildren(); i++) {
    var child = paragraph.getChild(i);
    var type = child.getType();
    if (type === DocumentApp.ElementType.TEXT) text += child.asText().getText();
    else if (type === DocumentApp.ElementType.RICH_LINK) text += ' ' + child.asRichLink().getUrl() + ' ';
  }
  return text;
}

// 0 = chữ thường; 1 đến 6 = Heading 1 đến Heading 6 (Title và Subtitle tính như Heading 1)
function headingLevel_(paragraph) {
  var H = DocumentApp.ParagraphHeading;
  var heading = paragraph.getHeading();
  if (heading === H.TITLE || heading === H.SUBTITLE) return 1;
  return [H.HEADING1, H.HEADING2, H.HEADING3, H.HEADING4, H.HEADING5, H.HEADING6].indexOf(heading) + 1;
}

// Các đoạn sau mục References cuối cùng, dừng ở mục lớn kế tiếp hoặc phụ lục
function listParagraphs_(paragraphs) {
  var start = -1;
  paragraphs.forEach(function (p, i) {
    if (LIST_HEADING.test(p.text.trim())) start = i;
  });
  if (start < 0) return null;
  var level = paragraphs[start].level || 6;
  var out = [];
  for (var i = start + 1; i < paragraphs.length; i++) {
    var p = paragraphs[i];
    var text = p.text.trim();
    if (text && p.level && p.level <= level) break;
    if (APPENDIX.test(text) && text.length < 80) break;
    // Tiêu đề nhỏ bên trong danh sách ("Journal articles") không phải trích dẫn
    if (!p.level) out.push(p);
  }
  return out;
}

function selectedParagraphs_(body, paragraphs) {
  var selection = DocumentApp.getActiveDocument().getSelection();
  if (!selection) return null;
  var picked = {};
  selection.getRangeElements().forEach(function (r) {
    // Leo từ chữ đang bôi đen lên tới đoạn văn nằm ngay dưới thân bài
    var element = r.getElement();
    while (element.getParent() && element.getParent().getType() !== DocumentApp.ElementType.BODY_SECTION) {
      element = element.getParent();
    }
    if (element.getParent()) picked[body.getChildIndex(element)] = true;
  });
  var out = paragraphs.filter(function (p) {
    return picked[p.at];
  });
  return out.length ? out : null;
}

function splitSoftBreaks_(text) {
  var out = [];
  text.split(/[\r\n\v]+/).forEach(function (line) {
    var clean = line.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (out.length && CONTINUATION.test(clean) && !LOWERCASE_SURNAME.test(clean)) out[out.length - 1] += ' ' + clean;
    else out.push(clean);
  });
  return out;
}
