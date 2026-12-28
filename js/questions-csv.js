/* CSV parse and serialize for Admin question import/export.
 * Handles UTF-8 BOM, quoted commas, escaped quotes, and newlines.
 * No build step. Loaded as a plain script before js/app.js.
 */
(function (root) {
  var HEADERS = [
    "id",
    "type",
    "prompt",
    "choices",
    "matchColumns",
    "correctAnswer",
    "explanation",
    "difficulty",
    "qualifications",
    "topic",
    "referenceId",
    "referenceDetail",
    "imageSrc",
    "imageAlt",
    "imageCaption",
    "imageCredit"
  ];

  function stripBom(text) {
    if (text && text.charCodeAt(0) === 0xFEFF) {
      return text.slice(1);
    }
    return text || "";
  }

  function parseCsv(text) {
    var source = stripBom(String(text || ""));
    var rows = [];
    var row = [];
    var field = "";
    var i = 0;
    var inQuotes = false;
    var line = 1;
    var rowStartLine = 1;

    function pushRow() {
      row.push(field);
      rows.push({ line: rowStartLine, cells: row });
      row = [];
      field = "";
    }

    while (i < source.length) {
      var ch = source.charAt(i);
      if (inQuotes) {
        if (ch === '"') {
          if (source.charAt(i + 1) === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i += 1;
          continue;
        }
        if (ch === "\n") {
          line += 1;
        }
        field += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inQuotes = true;
        i += 1;
        continue;
      }
      if (ch === ",") {
        row.push(field);
        field = "";
        i += 1;
        continue;
      }
      if (ch === "\r") {
        i += 1;
        continue;
      }
      if (ch === "\n") {
        pushRow();
        line += 1;
        rowStartLine = line;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
    }

    if (inQuotes) {
      throw new Error("The CSV file has an unclosed quote. Check that every quoted cell is closed.");
    }
    if (field.length || row.length) {
      pushRow();
    }
    return rows;
  }

  function isBlankRow(cells) {
    var i;
    for (i = 0; i < cells.length; i++) {
      if (String(cells[i] || "").trim()) {
        return false;
      }
    }
    return true;
  }

  function recordsFromCsv(text) {
    var parsed = parseCsv(text);
    if (!parsed.length) {
      throw new Error("The CSV file is empty.");
    }
    var headerCells = parsed[0].cells.map(function (cell) {
      return String(cell || "").trim();
    });
    var missing = HEADERS.filter(function (name) {
      return headerCells.indexOf(name) === -1;
    });
    if (missing.length) {
      throw new Error("The CSV header is missing: " + missing.join(", ") + ". Download the template and keep the header row.");
    }
    var records = [];
    var r;
    for (r = 1; r < parsed.length; r++) {
      if (isBlankRow(parsed[r].cells)) {
        continue;
      }
      var record = { _row: parsed[r].line };
      var c;
      for (c = 0; c < HEADERS.length; c++) {
        var index = headerCells.indexOf(HEADERS[c]);
        record[HEADERS[c]] = index === -1 ? "" : String(parsed[r].cells[index] || "").trim();
      }
      records.push(record);
    }
    return records;
  }

  function csvEscape(value) {
    var text = value == null ? "" : String(value);
    if (/[",\r\n]/.test(text)) {
      return '"' + text.replace(/"/g, '""') + '"';
    }
    return text;
  }

  function serializeCsv(records) {
    var lines = [HEADERS.join(",")];
    var i;
    for (i = 0; i < records.length; i++) {
      var record = records[i] || {};
      lines.push(HEADERS.map(function (name) {
        return csvEscape(record[name]);
      }).join(","));
    }
    return lines.join("\r\n") + "\r\n";
  }

  function splitList(value) {
    if (!value) {
      return [];
    }
    return String(value).split("|").map(function (part) {
      return part.trim();
    }).filter(Boolean);
  }

  function parsePairs(value) {
    return splitList(value).map(function (part) {
      var eq = part.indexOf("=");
      if (eq === -1) {
        return { value: part, text: part };
      }
      return {
        value: part.slice(0, eq).trim(),
        text: part.slice(eq + 1).trim()
      };
    });
  }

  function formatPairs(items) {
    return (items || []).map(function (item) {
      return String(item.value || "") + "=" + String(item.text || "");
    }).join("|");
  }

  function parseTrueFalse(value) {
    var text = String(value || "").trim().toLowerCase();
    if (text === "true") {
      return true;
    }
    if (text === "false") {
      return false;
    }
    return null;
  }

  function questionFromRecord(record) {
    var type = record.type;
    var question = {
      id: record.id,
      type: type,
      prompt: record.prompt,
      explanation: record.explanation,
      difficulty: record.difficulty,
      qualifications: splitList(record.qualifications),
      topic: record.topic,
      referenceId: record.referenceId,
      referenceDetail: record.referenceDetail
    };
    if (record.imageSrc) {
      question.image = {
        src: record.imageSrc,
        alt: record.imageAlt
      };
      if (record.imageCaption) {
        question.image.caption = record.imageCaption;
      }
      if (record.imageCredit) {
        question.image.credit = record.imageCredit;
      }
    }
    if (type === "multiple-choice") {
      question.choices = parsePairs(record.choices);
      question.correctAnswer = record.correctAnswer;
    } else if (type === "true-false") {
      question.correctAnswer = parseTrueFalse(record.correctAnswer);
    } else if (type === "fill-in") {
      var answers = splitList(record.correctAnswer);
      question.correctAnswer = answers.length === 1 ? answers[0] : answers;
    } else if (type === "matching") {
      question.choices = {
        rows: parsePairs(record.choices),
        columns: parsePairs(record.matchColumns)
      };
      var map = {};
      parsePairs(record.correctAnswer).forEach(function (pair) {
        if (pair.value) {
          map[pair.value] = pair.text;
        }
      });
      question.correctAnswer = map;
    } else {
      question.correctAnswer = record.correctAnswer;
    }
    return question;
  }

  function recordFromQuestion(question) {
    var image = question.image || {};
    var record = {
      id: question.id || "",
      type: question.type || "",
      prompt: question.prompt || "",
      choices: "",
      matchColumns: "",
      correctAnswer: "",
      explanation: question.explanation || "",
      difficulty: question.difficulty || "",
      qualifications: (question.qualifications || []).join("|"),
      topic: question.topic || "",
      referenceId: question.referenceId || "",
      referenceDetail: question.referenceDetail || "",
      imageSrc: image.src || "",
      imageAlt: image.alt || "",
      imageCaption: image.caption || "",
      imageCredit: image.credit || image.source || ""
    };
    if (question.type === "multiple-choice") {
      record.choices = formatPairs(question.choices);
      record.correctAnswer = question.correctAnswer == null ? "" : String(question.correctAnswer);
    } else if (question.type === "true-false") {
      record.correctAnswer = question.correctAnswer === true ? "true" : "false";
    } else if (question.type === "fill-in") {
      var answers = Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer];
      record.correctAnswer = answers.filter(function (item) {
        return item != null && String(item) !== "";
      }).join("|");
    } else if (question.type === "matching") {
      var choices = question.choices || {};
      record.choices = formatPairs(choices.rows);
      record.matchColumns = formatPairs(choices.columns);
      var answersMap = question.correctAnswer || {};
      record.correctAnswer = (choices.rows || []).map(function (row) {
        return String(row.value || "") + "=" + String(answersMap[row.value] || "");
      }).join("|");
    }
    return record;
  }

  root.UscgaQuestionsCsv = {
    HEADERS: HEADERS,
    parseCsv: parseCsv,
    recordsFromCsv: recordsFromCsv,
    serializeCsv: serializeCsv,
    questionFromRecord: questionFromRecord,
    recordFromQuestion: recordFromQuestion,
    splitList: splitList
  };
})(typeof window !== "undefined" ? window : global);
