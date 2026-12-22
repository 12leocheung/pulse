/* Pulse in the browser: a small interpreter for a subset of the language.
 *
 * This file is used by the book's IDE page. It is NOT the Pulse compiler:
 * the real compiler turns Pulse into C and builds a native program. This
 * preview runs most of the language that the book teaches, so you can try
 * examples without installing anything.
 *
 * Not supported here: match, generators (yield), modules that need a file,
 * memory and pointer tools, file/directory/net tools, operator overloading.
 *
 * `use` works for the built-in groups (`use math -> m`) and for any module
 * whose text you pass in:
 *   Pulse.run(code, { libraries: { ml: "..." } })
 * site/libraries.js holds the text of every library in lib/, copied there by
 * tools/sync_site_libraries.py. A module may use another module.
 *
 * Run in a browser:  <script src="pulse.js"></script> then Pulse.run(code)
 * Run in Node:       const Pulse = require("./pulse.js")
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Pulse = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  class PulseError extends Error {
    constructor(message, line) {
      super(message);
      this.name = "PulseError";
      this.line = line;
    }
  }

  const NOT_IN_PREVIEW = "is not supported in the browser preview";

  /* ------------------------------------------------------------------ */
  /* Lexer                                                              */
  /* ------------------------------------------------------------------ */

  const TWO_CHAR = [
    "**=", "//=", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=",
    "^=", "|=", "&=", "=>", "->", "**", "//", "&&", "||", "<<", ">>",
  ];
  const ONE_CHAR = "+-*/%^&|~!=<>()[]{},;:.?@";

  function lex(source) {
    const tokens = [];
    let i = 0;
    let line = 1;
    let column = 1;

    const push = (type, value, startLine) => {
      tokens.push({ type, value, line: startLine, column });
    };

    const readEscape = () => {
      const next = source[i];
      i += 1;
      column += 1;
      switch (next) {
        case "n": return "\n";
        case "t": return "\t";
        case "r": return "\r";
        case "0": return "\0";
        case "\\": return "\\";
        case '"': return '"';
        case "'": return "'";
        default: return next;
      }
    };

    while (i < source.length) {
      const ch = source[i];

      if (ch === "\n") {
        tokens.push({ type: "nl", value: "\n", line, column });
        i += 1;
        line += 1;
        column = 1;
        continue;
      }
      if (ch === " " || ch === "\t" || ch === "\r") {
        i += 1;
        column += 1;
        continue;
      }
      if (ch === "#") {
        while (i < source.length && source[i] !== "\n") {
          i += 1;
          column += 1;
        }
        continue;
      }

      // f-string or normal string
      if (ch === "f" && (source[i + 1] === '"' || source[i + 1] === "'")) {
        const startLine = line;
        i += 1;
        column += 1;
        const quote = source[i];
        i += 1;
        column += 1;
        let raw = "";
        while (i < source.length && source[i] !== quote) {
          if (source[i] === "\\") {
            i += 1;
            column += 1;
            raw += readEscape();
            continue;
          }
          if (source[i] === "\n") {
            raw += "\n";
            i += 1;
            line += 1;
            column = 1;
            continue;
          }
          raw += source[i];
          i += 1;
          column += 1;
        }
        i += 1;
        column += 1;
        tokens.push({ type: "fstr", value: raw, line: startLine, column });
        continue;
      }

      if (ch === '"' || ch === "'") {
        const startLine = line;
        const quote = ch;
        i += 1;
        column += 1;
        let text = "";
        while (i < source.length && source[i] !== quote) {
          if (source[i] === "\\") {
            i += 1;
            column += 1;
            text += readEscape();
            continue;
          }
          if (source[i] === "\n") {
            text += "\n";
            i += 1;
            line += 1;
            column = 1;
            continue;
          }
          text += source[i];
          i += 1;
          column += 1;
        }
        i += 1;
        column += 1;
        tokens.push({ type: "str", value: text, line: startLine, column });
        continue;
      }

      if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(source[i + 1] || ""))) {
        const start = i;
        const startLine = line;
        while (i < source.length && /[0-9]/.test(source[i])) i += 1;
        if (source[i] === "." && /[0-9]/.test(source[i + 1] || "")) {
          i += 1;
          while (i < source.length && /[0-9]/.test(source[i])) i += 1;
        } else if (source[i] === "." && !/[A-Za-z_]/.test(source[i + 1] || "")) {
          i += 1;
        }
        if (source[i] === "e" || source[i] === "E") {
          const save = i;
          i += 1;
          if (source[i] === "+" || source[i] === "-") i += 1;
          if (/[0-9]/.test(source[i] || "")) {
            while (i < source.length && /[0-9]/.test(source[i])) i += 1;
          } else {
            i = save;
          }
        }
        const text = source.slice(start, i);
        column += i - start;
        tokens.push({ type: "num", value: Number(text), line: startLine, column });
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        const start = i;
        const startLine = line;
        while (i < source.length && /[A-Za-z0-9_]/.test(source[i])) i += 1;
        const text = source.slice(start, i);
        column += i - start;
        tokens.push({ type: "name", value: text, line: startLine, column });
        continue;
      }

      const triple = source.slice(i, i + 3);
      if (triple === "..." || triple === "**=" || triple === "//=") {
        tokens.push({ type: "op", value: triple, line, column });
        i += 3;
        column += 3;
        continue;
      }
      const two = source.slice(i, i + 2);
      if (TWO_CHAR.includes(two)) {
        tokens.push({ type: "op", value: two, line, column });
        i += 2;
        column += 2;
        continue;
      }
      if (ONE_CHAR.includes(ch)) {
        tokens.push({ type: "op", value: ch, line, column });
        i += 1;
        column += 1;
        continue;
      }

      throw new PulseError(
        `Unexpected character '${ch}' at line ${line}, column ${column}.`,
        line
      );
    }

    tokens.push({ type: "eof", value: "", line, column });
    return tokens;
  }

  /* ------------------------------------------------------------------ */
  /* Parser                                                             */
  /* ------------------------------------------------------------------ */

  const KEYWORDS = new Set([
    "func", "return", "true", "false", "none", "in", "contains", "and",
    "or", "not", "new", "if", "else", "loop", "break", "skip", "class",
    "struct", "union", "volatile", "let", "const", "stack", "heap", "use",
    "error", "match", "case", "default", "try", "catch", "finally", "enum",
    "defer", "yield", "while",
  ]);

  const PRECEDENCE = {
    "or": 1,
    "and": 2,
    "==": 4, "!=": 4, "<": 4, "<=": 4, ">": 4, ">=": 4, "contains": 4,
    "|": 5,
    "^": 6,
    "&": 7,
    "<<": 8, ">>": 8,
    "+": 9, "-": 9,
    "*": 10, "/": 10, "//": 10, "%": 10,
    "**": 12,
  };

  class Parser {
    constructor(tokens) {
      this.tokens = tokens;
      this.pos = 0;
      this.branchCounter = 0;
    }

    peek(offset = 0) {
      return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
    }

    next() {
      return this.tokens[this.pos++];
    }

    error(message) {
      const token = this.peek();
      throw new PulseError(
        `${message} (line ${token.line}, column ${token.column}; found '${token.value}').`,
        token.line
      );
    }

    skipNewlines() {
      while (this.peek().type === "nl" || this.peek().value === ";") this.pos += 1;
    }

    check(value) {
      const token = this.peek();
      return token.type === "op" && token.value === value;
    }

    checkName(value) {
      const token = this.peek();
      return token.type === "name" && token.value === value;
    }

    accept(value) {
      if (this.check(value)) {
        this.pos += 1;
        return true;
      }
      return false;
    }

    expect(value) {
      if (!this.accept(value)) this.error(`Expected '${value}'`);
    }

    expectName() {
      const token = this.peek();
      if (token.type !== "name") this.error("Expected a name");
      this.pos += 1;
      return token.value;
    }

    parseProgram() {
      const statements = [];
      this.skipNewlines();
      while (this.peek().type !== "eof") {
        statements.push(this.statement());
        this.skipNewlines();
      }
      return statements;
    }

    /* ---------------------------- statements --------------------------- */

    statement() {
      const token = this.peek();

      if (token.type === "name") {
        switch (token.value) {
          case "let":
          case "const":
            return this.declaration();
          case "func":
            if (this.peek(1).type === "op" && this.peek(1).value === "." &&
                this.peek(2).type === "name" && this.peek(2).value === "globals") {
              // func.globals = [name] is a compiler instruction. The preview
              // uses normal scoping, so the statement only needs to be read.
              this.pos += 3;
              this.expect("=");
              this.expression();
              return { type: "noop" };
            }
            return this.functionDeclaration();
          case "if":
            return this.ifStatement();
          case "loop":
            return this.loopStatement();
          case "break":
            this.pos += 1;
            return { type: "break", line: token.line };
          case "skip":
            this.pos += 1;
            return { type: "continue", line: token.line };
          case "return":
            return this.returnStatement();
          case "try":
            return this.tryStatement();
          case "class":
          case "struct":
          case "union":
            return this.classDeclaration(token.value);
          case "enum":
            return this.enumDeclaration();
          case "match":
            throw new PulseError(
              `match ${NOT_IN_PREVIEW}. Build your program with the real Pulse compiler.`,
              token.line
            );
          case "use": {
            const next = this.peek(1);
            const moduleName = next && next.value ? next.value : "that name";
            throw new PulseError(
              `The module '${moduleName}' was not found. Add ${moduleName}.pulse in the Files panel, ` +
                "or use math, use time, or one of the libraries in lib/.",
              token.line
            );
          }
          case "defer":
            this.pos += 1;
            return { type: "defer", body: this.block() };
          case "yield":
            throw new PulseError(
              `yield ${NOT_IN_PREVIEW}. Generators need the real Pulse compiler.`,
              token.line
            );
          case "while":
            throw new PulseError(
              "A standalone while does not exist. Write loop while condition { }.",
              token.line
            );
          case "for":
            throw new PulseError(
              "The loop word is 'loop'. Write loop item in items { }.",
              token.line
            );
          default:
            break;
        }
      }

      return this.expressionStatement();
    }

    declaration() {
      const keyword = this.next().value; // let or const
      let storage = null;
      if (this.checkName("stack") || this.checkName("heap")) {
        storage = this.next().value;
      }
      // let volatile name = value
      while (this.checkName("volatile")) this.next();
      let declaredType = null;
      if (this.accept(":")) {
        declaredType = this.typeText();
      }

      const names = [];
      const pointerNames = [];
      const firstPointer = this.accept("*");
      names.push(this.expectName());
      pointerNames.push(firstPointer);
      while (this.accept(",")) {
        const pointer = this.accept("*");
        names.push(this.expectName());
        pointerNames.push(pointer);
      }

      const values = [];
      if (this.accept("=")) {
        values.push(this.expression());
        while (this.accept(",")) {
          values.push(this.expression());
        }
      } else if (names.length > 1) {
        this.error("A multi-name declaration needs a value");
      }

      return {
        type: "declare",
        mutable: keyword === "let",
        storage,
        declaredType,
        names,
        pointerNames,
        values,
        line: this.peek().line,
      };
    }

    typeText() {
      // Accept type names such as int4, list(int4), int32[4] and string?.
      let text = "";
      const token = this.peek();
      if (token.type !== "name") this.error("Expected a type name");
      text += this.next().value;
      if (this.accept("?")) text += "?";
      while (this.check("(") || this.check("[")) {
        const open = this.next().value;
        const close = open === "(" ? ")" : "]";
        text += open;
        this.skipNewlines();
        while (!this.check(close)) {
          const part = this.next();
          if (part.type === "eof") this.error("Unclosed type");
          text += part.value;
          if (this.check(",")) {
            this.next();
            text += ",";
          }
          if (this.check("?")) {
            this.next();
            text += "?";
          }
          this.skipNewlines();
        }
        this.next();
        text += close;
        if (this.accept("?")) text += "?";
      }
      return text;
    }

    parameters() {
      this.expect("(");
      const parameters = [];
      let variadic = null;
      this.skipNewlines();
      while (!this.check(")")) {
        if (this.accept("...")) {
          variadic = this.expectName();
          this.skipNewlines();
          break;
        }
        const name = this.expectName();
        let type = null;
        if (this.accept(":")) type = this.typeText();
        let defaultValue = null;
        if (this.accept("=")) defaultValue = this.expression();
        parameters.push({ name, type, defaultValue });
        this.skipNewlines();
        if (!this.accept(",")) break;
        this.skipNewlines();
      }
      this.expect(")");
      return { parameters, variadic };
    }

    block() {
      this.skipNewlines();
      this.expect("{");
      const statements = [];
      this.skipNewlines();
      while (!this.check("}")) {
        if (this.peek().type === "eof") this.error("Block is missing a closing '}'");
        statements.push(this.statement());
        this.skipNewlines();
      }
      this.expect("}");
      return statements;
    }

    functionDeclaration() {
      this.next(); // func
      const name = this.expectName();
      if (this.check("<")) this.genericHeader();
      const { parameters, variadic } = this.parameters();
      const body = this.block();
      return { type: "function", name, parameters, variadic, body, line: this.peek().line };
    }

    genericHeader() {
      // <T>, <T: numeric>, <A, B>. The preview ignores the constraint.
      this.expect("<");
      let depth = 1;
      while (depth > 0) {
        const token = this.next();
        if (token.type === "eof") this.error("Unclosed generic header");
        if (token.type === "op" && token.value === "<") depth += 1;
        if (token.type === "op" && token.value === ">") depth -= 1;
      }
    }

    ifStatement() {
      this.next(); // if
      const branches = [];
      let outputName = null;
      let condition = this.expression();
      if (this.accept("=>")) {
        outputName = this.expectName();
      }
      let body = this.block();
      branches.push({ condition, body });
      let elseBody = [];

      for (;;) {
        this.skipNewlinesBetween();
        if (!this.checkName("else")) break;
        this.next();
        this.skipNewlinesBetween();
        if (this.checkName("if")) {
          this.next();
          const nextCondition = this.expression();
          const nextBody = this.block();
          branches.push({ condition: nextCondition, body: nextBody });
        } else {
          elseBody = this.block();
          break;
        }
      }

      return { type: "if", branches, elseBody, outputName };
    }

    skipNewlinesBetween() {
      // Newlines before else/else if are allowed.
      const save = this.pos;
      while (this.peek().type === "nl") this.pos += 1;
      if (!this.checkName("else")) this.pos = save;
    }

    loopStatement() {
      this.next(); // loop
      if (this.checkName("while")) {
        this.next();
        const condition = this.expression();
        const body = this.block();
        return { type: "while", condition, body };
      }
      const variable = this.expectName();
      if (!this.checkName("in")) {
        this.error("Iterable loops use 'loop item in iterable'");
      }
      this.next();
      const iterable = this.expression();
      const body = this.block();
      return { type: "for", variable, iterable, body };
    }

    returnStatement() {
      this.next(); // return
      if (this.peek().type === "nl" || this.check("}") || this.peek().type === "eof") {
        return { type: "return", values: [] };
      }
      if (this.check(";")) return { type: "return", values: [] };
      const values = [this.expression()];
      while (this.accept(",")) values.push(this.expression());
      return { type: "return", values };
    }

    tryStatement() {
      this.next(); // try
      const tryBody = this.block();
      this.skipNewlinesBetween();
      if (!this.checkName("catch")) this.error("try needs a catch block");
      this.next();
      const errorName = this.expectName();
      const catchBody = this.block();
      let finallyBody = [];
      this.skipNewlinesBetween();
      if (this.checkName("finally")) {
        this.next();
        finallyBody = this.block();
      }
      return { type: "try", tryBody, errorName, catchBody, finallyBody };
    }

    classDeclaration(kind) {
      this.next();
      const name = this.expectName();
      this.skipNewlines();
      this.expect("{");
      const fields = [];
      const methods = [];
      this.skipNewlines();
      while (!this.check("}")) {
        if (this.checkName("let") || this.checkName("const")) {
          const mutable = this.next().value === "let";
          let declaredType = null;
          if (this.accept(":")) declaredType = this.typeText();
          const fieldName = this.expectName();
          let value = null;
          if (this.accept("=")) value = this.expression();
          fields.push({ name: fieldName, value, mutable, kind, declaredType });
        } else if (this.checkName("func")) {
          const method = this.functionDeclaration();
          methods.push(method);
        } else if (this.checkName("volatile")) {
          this.next();
          continue;
        } else {
          this.error("Expected a field or a method in the class body");
        }
        this.skipNewlines();
      }
      this.expect("}");
      return { type: "class", kind, name, fields, methods };
    }

    enumDeclaration() {
      this.next(); // enum
      const name = this.expectName();
      this.skipNewlines();
      this.expect("{");
      const members = [];
      this.skipNewlines();
      while (!this.check("}")) {
        const member = this.expectName();
        let value = null;
        if (this.accept("=")) value = this.expression();
        members.push({ name: member, value });
        this.skipNewlines();
        while (this.accept(",")) this.skipNewlines();
      }
      this.expect("}");
      return { type: "enum", name, members };
    }

    expressionStatement() {
      const first = this.expression();
      const token = this.peek();

      if (token.type === "op" && ["=", "+=", "-=", "*=", "/=", "//=", "%=", "**="].includes(token.value)) {
        const operator = this.next().value;
        const value = this.expression();
        return { type: "assign", target: first, operator, value, line: token.line };
      }

      // a, b = b, a
      if (token.type === "op" && token.value === ",") {
        const targets = [first];
        while (this.accept(",")) targets.push(this.expression());
        this.expect("=");
        const values = [this.expression()];
        while (this.accept(",")) values.push(this.expression());
        return { type: "multiassign", targets, values, line: token.line };
      }

      return { type: "expression", expression: first, line: token.line };
    }

    /* ---------------------------- expressions -------------------------- */

    expression(minPrecedence = 0) {
      let left = this.unary();
      for (;;) {
        const token = this.peek();
        let operator = null;
        if (token.type === "op" && PRECEDENCE[token.value] !== undefined) {
          operator = token.value;
        } else if (token.type === "name" && (token.value === "and" || token.value === "or" || token.value === "contains")) {
          operator = token.value;
        }
        if (operator === null) break;

        const precedence = PRECEDENCE[operator];
        if (precedence < minPrecedence) break;
        this.next();

        // ** is right-associative
        const nextMin = operator === "**" ? precedence : precedence + 1;
        const right = this.expression(nextMin);
        left = { type: "binary", operator, left, right, line: token.line };
      }
      return left;
    }

    unary() {
      const token = this.peek();
      if (token.type === "op" && (token.value === "-" || token.value === "+")) {
        this.next();
        let operand = this.unary();
        if (token.value === "-") return { type: "unary", operator: "-", operand };
        return operand;
      }
      if (token.type === "op" && (token.value === "not" || token.value === "!")) {
        this.next();
        return { type: "unary", operator: "not", operand: this.unary() };
      }
      if (token.type === "name" && token.value === "not") {
        this.next();
        return { type: "unary", operator: "not", operand: this.unary() };
      }
      if (token.type === "op" && token.value === "~") {
        this.next();
        return { type: "unary", operator: "~", operand: this.unary() };
      }
      if (token.type === "op" && token.value === "&") {
        this.next();
        return { type: "unary", operator: "&", operand: this.unary(), line: token.line };
      }
      if (token.type === "op" && token.value === "*") {
        this.next();
        return { type: "unary", operator: "*", operand: this.unary(), line: token.line };
      }
      if (token.type === "name" && token.value === "new") {
        this.next();
        const name = this.expectName();
        const args = this.arguments();
        return { type: "new", className: name, args, line: token.line };
      }
      return this.postfix();
    }

    postfix() {
      let node = this.primary();
      for (;;) {
        const token = this.peek();

        if (this.check("(")) {
          const args = this.arguments();
          node = { type: "call", callee: node, args, line: token.line };
          continue;
        }
        if (this.check("[")) {
          this.next();
          this.skipNewlines();
          let start = null;
          let stop = null;
          let step = null;
          let isSlice = false;
          if (!this.check(":")) start = this.expression();
          if (this.accept(":")) {
            isSlice = true;
            if (!this.check("]") && !this.check(":")) stop = this.expression();
            if (this.accept(":")) {
              if (!this.check("]")) step = this.expression();
            }
          }
          this.skipNewlines();
          this.expect("]");
          node = isSlice
            ? { type: "slice", object: node, start, stop, step, line: token.line }
            : { type: "index", object: node, index: start, line: token.line };
          continue;
        }
        if (this.check(".")) {
          this.next();
          const name = this.expectName();
          node = { type: "member", object: node, name, line: token.line };
          continue;
        }
        break;
      }
      return node;
    }

    arguments() {
      this.expect("(");
      const args = [];
      this.skipNewlines();
      while (!this.check(")")) {
        let name = null;
        if (this.peek().type === "name" && this.peek(1).type === "op" && this.peek(1).value === "=") {
          name = this.next().value;
          this.next();
        }
        args.push({ name, value: this.expression() });
        this.skipNewlines();
        if (!this.accept(",")) break;
        this.skipNewlines();
      }
      this.expect(")");
      return args;
    }

    primary() {
      const token = this.peek();

      if (token.type === "num") {
        this.next();
        return { type: "number", value: token.value, line: token.line };
      }
      if (token.type === "str") {
        this.next();
        return { type: "string", value: token.value, line: token.line };
      }
      if (token.type === "fstr") {
        this.next();
        return { type: "fstring", raw: token.value, line: token.line };
      }
      if (token.type === "op" && token.value === "(") {
        this.next();
        const first = this.expression();
        if (this.accept(",")) {
          const items = [first];
          while (!this.check(")")) {
            items.push(this.expression());
            if (!this.accept(",")) break;
          }
          this.expect(")");
          return { type: "tuple", items };
        }
        this.expect(")");
        return first;
      }
      if (token.type === "op" && token.value === "[") {
        this.next();
        this.skipNewlines();

        // Comprehension: [loop n in items { expression } if condition]
        if (this.checkName("loop")) {
          this.next();
          const variable = this.expectName();
          if (!this.checkName("in")) this.error("A comprehension needs 'loop item in items'");
          this.next();
          const iterable = this.expression();
          this.skipNewlines();
          this.expect("{");
          const expression = this.expression();
          this.expect("}");
          let condition = null;
          if (this.checkName("if")) {
            this.next();
            condition = this.expression();
          }
          this.skipNewlines();
          this.expect("]");
          return { type: "comprehension", variable, iterable, expression, condition };
        }

        const items = [];
        while (!this.check("]")) {
          items.push(this.expression());
          this.skipNewlines();
          if (!this.accept(",")) break;
          this.skipNewlines();
        }
        this.expect("]");
        return { type: "list", items };
      }
      if (token.type === "op" && token.value === "{") {
        this.next();
        const entries = [];
        this.skipNewlines();
        while (!this.check("}")) {
          const key = this.expression();
          this.expect(":");
          const value = this.expression();
          entries.push({ key, value });
          this.skipNewlines();
          if (!this.accept(",")) break;
          this.skipNewlines();
        }
        this.expect("}");
        return { type: "dict", entries };
      }

      if (token.type === "name") {
        const name = token.value;

        if (name === "true" || name === "false") {
          this.next();
          return { type: "boolean", value: name === "true" };
        }
        if (name === "none") {
          this.next();
          return { type: "none" };
        }
        if (name === "func") {
          // lambda: func(a, b) => expression
          this.next();
          const { parameters, variadic } = this.parameters();
          this.expect("=>");
          const body = this.expression();
          return { type: "lambda", parameters, variadic, body };
        }
        if (name === "set" && this.peek(1).type === "op" && this.peek(1).value === "{") {
          this.next();
          this.next();
          const items = [];
          this.skipNewlines();
          while (!this.check("}")) {
            items.push(this.expression());
            this.skipNewlines();
            if (!this.accept(",")) break;
            this.skipNewlines();
          }
          this.expect("}");
          return { type: "set", items };
        }
        if (name === "if") {
          // comprehension: [loop ... ] handled in list; nothing here
        }

        this.next();
        return { type: "variable", name, line: token.line };
      }

      this.error("Expected an expression");
    }
  }

  /* ------------------------------------------------------------------ */
  /* Values                                                             */
  /* ------------------------------------------------------------------ */

  class PulseTuple {
    constructor(items) {
      this.items = items;
    }
  }

  class PulseDict {
    constructor() {
      this.map = new Map();
    }
    set(key, value) {
      this.map.set(key, value);
    }
    get(key) {
      return this.map.get(key);
    }
    has(key) {
      return this.map.has(key);
    }
    get size() {
      return this.map.size;
    }
    keys() {
      return [...this.map.keys()];
    }
    values() {
      return [...this.map.values()];
    }
  }

  class PulseSet {
    constructor() {
      this.set = new Set();
    }
  }

  class PulseObject {
    constructor(className, fields) {
      this.className = className;
      this.fields = fields;
      this.activeMember = null;
    }
  }

  class PulseIterator {
    constructor(items) {
      this.items = items;
      this.index = 0;
    }
  }

  class PulseFunction {
    constructor(node, closure) {
      this.node = node;
      this.closure = closure;
    }
  }

  // A method name waiting for its call, for example inside ``value.upper``.
  class BoundMethod {
    constructor(receiver, name) {
      this.receiver = receiver;
      this.name = name;
    }
  }

  const NAMESPACES = new Set([
    "math", "text", "json", "path", "net", "time", "random",
    "file", "directory", "memory", "init", "input", "c", "comptime",
    "graphics",
  ]);

  class PulseClass {
    constructor(node) {
      this.node = node;
      this.name = node.name;
    }
  }

  /* --------------------------- Virtual files -------------------------- */

  function normalizeVirtualPath(input, line) {
    let raw = input === null || input === undefined ? "" : String(input);
    raw = raw.replace(/\\/g, "/");
    const parts = [];
    for (const part of raw.split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") {
        if (parts.length === 0) {
          throw new PulseError("Runtime error: path is outside the file system.", line);
        }
        parts.pop();
        continue;
      }
      parts.push(part);
    }
    return parts.join("/");
  }

  // A small browser file system. The IDE saves it in localStorage, and a
  // program runs with the same files that are shown in the Files panel.
  function createFileSystem() {
    const files = new Map();
    const directories = new Map();
    let rootModified = Math.floor(Date.now() / 1000);
    const encoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
    const byteLength = (text) => {
      const value = String(text);
      if (encoder) return encoder.encode(value).length;
      return typeof Buffer !== "undefined" ? Buffer.byteLength(value, "utf8") : value.length;
    };
    const stamp = () => Math.floor(Date.now() / 1000);
    const parentOf = (path) => {
      const at = path.lastIndexOf("/");
      return at < 0 ? "" : path.slice(0, at);
    };
    const nameOf = (path) => {
      const at = path.lastIndexOf("/");
      return at < 0 ? path : path.slice(at + 1);
    };
    const fail = (message, line) => {
      throw new PulseError("Runtime error: " + message, line);
    };
    const normalize = (path, line) => normalizeVirtualPath(path, line);

    function info(path, line) {
      let resolved = "";
      try {
        resolved = normalize(path, line);
      } catch (error) {
        return { exists: false, size: 0, is_file: false, is_directory: false, modified: 0 };
      }
      if (resolved === "") {
        return { exists: true, size: 0, is_file: false, is_directory: true, modified: rootModified };
      }
      if (files.has(resolved)) {
        const item = files.get(resolved);
        return {
          exists: true,
          size: byteLength(item.content),
          is_file: true,
          is_directory: false,
          modified: item.modified,
        };
      }
      if (directories.has(resolved)) {
        return {
          exists: true,
          size: 0,
          is_file: false,
          is_directory: true,
          modified: directories.get(resolved).modified,
        };
      }
      return { exists: false, size: 0, is_file: false, is_directory: false, modified: 0 };
    }

    function writeFile(path, content, append, line) {
      const raw = String(path);
      const resolved = normalize(path, line);
      if (resolved === "" || directories.has(resolved)) {
        fail(`cannot open file '${raw}' for writing.`, line);
      }
      const parent = parentOf(resolved);
      if (parent !== "" && !directories.has(parent)) {
        fail(`cannot open file '${raw}' for writing.`, line);
      }
      const text = String(content);
      const old = files.get(resolved);
      const next = append ? ((old ? old.content : "") + text) : text;
      files.set(resolved, { content: next, modified: stamp() });
      rootModified = stamp();
      return byteLength(text);
    }

    return {
      exists(path, line = null) {
        return info(path, line).exists;
      },
      isFile(path, line = null) {
        return !!info(path, line).is_file;
      },
      isDirectory(path, line = null) {
        return !!info(path, line).is_directory;
      },
      info,
      size(path, line = null) {
        const result = info(path, line);
        if (!result.exists) fail(`cannot read file information for '${path}'.`, line);
        return result.size;
      },
      load(path, line = null) {
        const raw = String(path);
        const resolved = normalize(path, line);
        if (resolved === "" || !files.has(resolved)) {
          fail(`cannot open file '${raw}' for reading.`, line);
        }
        return files.get(resolved).content;
      },
      save(path, content, line = null) {
        return writeFile(path, content, false, line);
      },
      add(path, content, line = null) {
        return writeFile(path, content, true, line);
      },
      remove(path, line = null) {
        const raw = String(path);
        const resolved = normalize(path, line);
        if (resolved === "" || directories.has(resolved) || !files.has(resolved)) {
          fail(`cannot remove file '${raw}'.`, line);
        }
        files.delete(resolved);
        rootModified = stamp();
        return true;
      },
      createDir(path, line = null) {
        const raw = String(path);
        const resolved = normalize(path, line);
        if (resolved === "") return false;
        if (directories.has(resolved)) return false;
        if (files.has(resolved)) fail(`cannot create directory '${raw}'.`, line);
        const parent = parentOf(resolved);
        if (parent !== "" && !directories.has(parent)) {
          fail(`cannot create directory '${raw}'.`, line);
        }
        directories.set(resolved, { modified: stamp() });
        rootModified = stamp();
        return true;
      },
      listDir(path, line = null) {
        const raw = String(path);
        const resolved = normalize(path, line);
        if (resolved !== "" && !directories.has(resolved)) {
          fail(`cannot list directory '${raw}'.`, line);
        }
        const prefix = resolved === "" ? "" : resolved + "/";
        const names = new Set();
        for (const key of files.keys()) {
          if (key.startsWith(prefix)) {
            const rest = key.slice(prefix.length);
            if (!rest.includes("/")) names.add(rest);
          }
        }
        for (const key of directories.keys()) {
          if (key.startsWith(prefix)) {
            const rest = key.slice(prefix.length);
            if (!rest.includes("/")) names.add(rest);
          }
        }
        return [...names].sort();
      },
      removeDir(path, line = null) {
        const raw = String(path);
        const resolved = normalize(path, line);
        if (resolved === "" || !directories.has(resolved)) {
          fail(`cannot remove directory '${raw}'.`, line);
        }
        const prefix = resolved + "/";
        for (const key of files.keys()) if (key.startsWith(prefix)) fail(`cannot remove directory '${raw}'.`, line);
        for (const key of directories.keys()) if (key.startsWith(prefix)) fail(`cannot remove directory '${raw}'.`, line);
        directories.delete(resolved);
        rootModified = stamp();
        return true;
      },
      rename(oldPath, newPath, line = null) {
        const rawOld = String(oldPath);
        const rawNew = String(newPath);
        const from = normalize(oldPath, line);
        const to = normalize(newPath, line);
        if (from === "" || to === "" || from === to) fail(`cannot rename '${rawOld}' to '${rawNew}'.`, line);
        if (files.has(from) || directories.has(from)) {
          if (files.has(to) || directories.has(to)) {
            fail(`cannot rename '${rawOld}' to '${rawNew}': the new name already exists.`, line);
          }
          const parent = parentOf(to);
          if (parent !== "" && !directories.has(parent)) {
            fail(`cannot rename '${rawOld}' to '${rawNew}'.`, line);
          }
          if (files.has(from)) {
            const item = files.get(from);
            files.delete(from);
            files.set(to, { content: item.content, modified: stamp() });
          } else {
            const movedDirs = [...directories.keys()].filter((key) => key === from || key.startsWith(from + "/"));
            const movedFiles = [...files.keys()].filter((key) => key.startsWith(from + "/"));
            for (const key of movedDirs) directories.delete(key);
            for (const key of movedFiles) files.delete(key);
            for (const key of movedDirs) {
              const target = to + key.slice(from.length);
              directories.set(target, { modified: stamp() });
            }
            for (const key of movedFiles) {
              const target = to + key.slice(from.length);
              const item = files.get(key);
              files.set(target, { content: item.content, modified: stamp() });
            }
            directories.set(to, { modified: stamp() });
          }
          rootModified = stamp();
          return true;
        }
        fail(`cannot rename '${rawOld}': it does not exist.`, line);
      },
      entries() {
        const out = [];
        for (const [path, item] of directories) {
          out.push({
            path,
            name: nameOf(path),
            directory: true,
            size: 0,
            modified: item.modified,
            depth: path.split("/").length,
            parent: parentOf(path),
          });
        }
        for (const [path, item] of files) {
          out.push({
            path,
            name: nameOf(path),
            directory: false,
            size: byteLength(item.content),
            modified: item.modified,
            depth: path.split("/").length,
            parent: parentOf(path),
          });
        }
        out.sort((a, b) => a.path.localeCompare(b.path));
        return out;
      },
      serialize() {
        return {
          version: 1,
          rootModified,
          directories: [...directories.entries()].map(([path, item]) => [path, item.modified]),
          files: [...files.entries()].map(([path, item]) => [path, item.content, item.modified]),
        };
      },
      restore(data) {
        files.clear();
        directories.clear();
        if (!data || typeof data !== "object") return;
        if (typeof data.rootModified === "number") rootModified = data.rootModified;
        if (Array.isArray(data.directories)) {
          for (const item of data.directories) {
            if (!Array.isArray(item) || typeof item[0] !== "string") continue;
            let path;
            try {
              path = normalizeVirtualPath(item[0]);
            } catch (error) {
              continue;
            }
            if (path) directories.set(path, { modified: Number(item[1]) || 0 });
          }
        }
        if (Array.isArray(data.files)) {
          for (const item of data.files) {
            if (!Array.isArray(item) || typeof item[0] !== "string") continue;
            let path;
            try {
              path = normalizeVirtualPath(item[0]);
            } catch (error) {
              continue;
            }
            if (!path) continue;
            const parent = parentOf(path);
            if (parent !== "" && !directories.has(parent)) {
              const parts = parent.split("/");
              let current = "";
              for (const part of parts) {
                current = current ? current + "/" + part : part;
                if (!directories.has(current)) directories.set(current, { modified: stamp() });
              }
            }
            files.set(path, { content: String(item[1] === undefined ? "" : item[1]), modified: Number(item[2]) || 0 });
          }
        }
      },
    };
  }

  /* ---------------------------- Memory pointers ----------------------- */

  class PulsePointer {
    constructor(target) {
      this.target = target;
    }
  }

  function pointerIsValid(pointer) {
    if (!(pointer instanceof PulsePointer) || !pointer.target) return false;
    const target = pointer.target;
    if (target.kind === "cell") return !!(target.cell && target.cell.alive);
    if (target.kind === "item") return !target.cell || target.cell.alive;
    return false;
  }

  function readPointerValue(pointer, line) {
    if (!(pointer instanceof PulsePointer)) {
      throw new PulseError("Runtime error: dereference requires a valid memory address.", line);
    }
    const target = pointer.target;
    if (!pointerIsValid(pointer)) {
      throw new PulseError("Runtime error: invalid memory address (points to freed memory).", line);
    }
    if (target.kind === "cell") return target.cell.read(line);
    if (target.kind === "item") {
      const array = target.array;
      if (!Array.isArray(array) && !(array instanceof PulseTuple)) {
        throw new PulseError("Runtime error: pointer does not refer to an array.", line);
      }
      const items = Array.isArray(array) ? array : array.items;
      if (target.index < 0 || target.index >= items.length) {
        throw new PulseError("Runtime error: pointer is outside the array bounds.", line);
      }
      return Array.isArray(array) ? array[target.index] : array.items[target.index];
    }
    throw new PulseError("Runtime error: invalid memory address.", line);
  }

  function writePointerValue(pointer, value, line) {
    if (!(pointer instanceof PulsePointer)) {
      throw new PulseError("Runtime error: memory.write needs a memory address.", line);
    }
    const target = pointer.target;
    if (!pointerIsValid(pointer)) {
      throw new PulseError("Runtime error: invalid memory address (points to freed memory).", line);
    }
    if (target.kind === "cell") {
      target.cell.write(value, line);
      return;
    }
    if (target.kind === "item") {
      const array = target.array;
      if (!Array.isArray(array)) {
        throw new PulseError("Runtime error: pointer does not refer to a mutable array.", line);
      }
      if (target.index < 0 || target.index >= array.length) {
        throw new PulseError("Runtime error: pointer is outside the array bounds.", line);
      }
      array[target.index] = value;
      return;
    }
    throw new PulseError("Runtime error: invalid memory address.", line);
  }

  function freePointerValue(pointer, line) {
    if (!(pointer instanceof PulsePointer)) {
      throw new PulseError("Runtime error: free(value) expects a memory address; use free(variable) to remove a variable.", line);
    }
    if (!pointerIsValid(pointer)) {
      throw new PulseError("Runtime error: invalid memory address (points to freed memory).", line);
    }
    const target = pointer.target;
    if (target.cell) {
      target.cell.alive = false;
      target.cell.value = null;
      target.cell.alias = null;
    }
  }

  class PulseCell {
    constructor(value, constant = false, heap = false, name = "") {
      this.value = value;
      this.constant = constant;
      this.heap = heap;
      this.name = name;
      this.alive = true;
      this.alias = null;
    }
    read(line) {
      if (!this.alive) {
        throw new PulseError(`Runtime error: variable '${this.name}' does not exist (it was freed).`, line);
      }
      if (this.alias) return readPointerValue(this.alias, line);
      if (this.value instanceof PulsePointer && !pointerIsValid(this.value)) {
        throw new PulseError(`Runtime error: variable '${this.name}' points to freed memory.`, line);
      }
      return this.value;
    }
    write(value, line) {
      if (!this.alive) {
        throw new PulseError(`Runtime error: variable '${this.name}' does not exist (it was freed).`, line);
      }
      if (this.constant) {
        throw new PulseError(`Runtime error: cannot change constant '${this.name}'.`, line);
      }
      if (this.alias) {
        writePointerValue(this.alias, value, line);
        return;
      }
      this.value = value;
    }
    release() {
      if (this.heap || !this.alive) return;
      this.alive = false;
      this.value = null;
      this.alias = null;
    }
  }

  function isCollection(value) {
    return Array.isArray(value) || value instanceof PulseTuple ||
      value instanceof PulseDict || value instanceof PulseSet;
  }

  function typeName(value) {
    if (value === null || value === undefined) return "none";
    if (typeof value === "number") return Number.isInteger(value) ? "integer" : "float";
    if (typeof value === "string") return "string";
    if (typeof value === "boolean") return "bool";
    if (Array.isArray(value)) return "list";
    if (value instanceof PulseTuple) return "tuple";
    if (value instanceof PulseDict) return "dict";
    if (value instanceof PulseSet) return "set";
    if (value instanceof PulseFunction) return "function";
    if (value instanceof PulseObject) return value.className;
    if (value instanceof PulseIterator) return "iterator";
    if (value instanceof PulseClass) return "class";
    if (value instanceof PulsePointer) return "mem";
    return "value";
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) {
      if (Number.isNaN(value)) return "nan";
      return value > 0 ? "inf" : "-inf";
    }
    if (Number.isInteger(value) && Math.abs(value) < 1e21) return String(value);
    let text = value.toPrecision(15);
    if (text.includes("e") || text.includes("E")) return text;
    text = text.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    return text;
  }

  function collectionTitle(value) {
    return `[collection: ${typeName(value)}, length=${lengthOf(value)}]`;
  }

  // Text form used by output(), f-strings and join().
  function toText(value) {
    if (value === null || value === undefined) return "none";
    if (typeof value === "number") return formatNumber(value);
    if (typeof value === "string") return value;
    if (typeof value === "boolean") return value ? "true" : "false";
    if (Array.isArray(value)) return collectionTitle(value);
    if (value instanceof PulseTuple) return collectionTitle(value);
    if (value instanceof PulseDict) return collectionTitle(value);
    if (value instanceof PulseSet) return collectionTitle(value);
    if (value instanceof PulseIterator) return `[iterator: ${value.index} of ${value.items.length}]`;
    if (value instanceof PulseObject) {
      return `[${value.className}]`;
    }
    if (value instanceof PulsePointer) return "[memory: address]";
    return String(value);
  }

  function displayText(value) {
    // output() shows the title form for collections.
    return toText(value);
  }

  function lengthOf(value) {
    if (typeof value === "string") return value.length;
    if (Array.isArray(value)) return value.length;
    if (value instanceof PulseTuple) return value.items.length;
    if (value instanceof PulseDict) return value.size;
    if (value instanceof PulseSet) return value.set.size;
    return 0;
  }

  function truthy(value) {
    if (value === null) return false;
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    if (typeof value === "string") return value.length > 0;
    return true;
  }

  function valuesEqual(left, right) {
    if (left === right) return true;
    if (typeof left === "number" && typeof right === "number") return left === right;
    if (Array.isArray(left) && Array.isArray(right)) {
      return left.length === right.length && left.every((item, i) => valuesEqual(item, right[i]));
    }
    if (left instanceof PulseTuple && right instanceof PulseTuple) {
      return left.items.length === right.items.length &&
        left.items.every((item, i) => valuesEqual(item, right.items[i]));
    }
    if (left instanceof PulseDict && right instanceof PulseDict) {
      if (left.size !== right.size) return false;
      for (const key of left.keys()) {
        if (!right.has(key) || !valuesEqual(left.get(key), right.get(key))) return false;
      }
      return true;
    }
    if (left instanceof PulseSet && right instanceof PulseSet) {
      if (left.set.size !== right.set.size) return false;
      for (const item of left.set) if (!right.set.has(item)) return false;
      return true;
    }
    if (left instanceof PulsePointer && right instanceof PulsePointer) {
      if (left.target.kind !== right.target.kind) return false;
      if (left.target.kind === "cell") return left.target.cell === right.target.cell;
      return left.target.array === right.target.array && left.target.index === right.target.index;
    }
    return false;
  }

  function asList(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === "string") return [...value];
    if (value instanceof PulseTuple) return value.items;
    if (value instanceof PulseSet) return [...value.set];
    if (value instanceof PulseDict) return value.keys();
    if (value instanceof PulseIterator) return value.items.slice(value.index);
    throw new PulseError(`Expected a collection, but found ${typeName(value)}.`);
  }

  function asDictKey(value) {
    if (value instanceof PulseTuple) return toText(value);
    return value;
  }

  /* ------------------------------------------------------------------ */
  /* Interpreter                                                        */
  /* ------------------------------------------------------------------ */

  class ReturnSignal {
    constructor(value) {
      this.value = value;
    }
  }
  class BreakSignal {}
  class ContinueSignal {}

  class Environment {
    constructor(parent = null) {
      this.parent = parent;
      this.cells = new Map();
    }
    define(name, value, constant = false, options = {}) {
      const cell = new PulseCell(value, constant, !!options.heap, name);
      this.cells.set(name, cell);
      return cell;
    }
    defineAlias(name, pointer, constant = false) {
      const cell = new PulseCell(null, constant, false, name);
      cell.alias = pointer;
      this.cells.set(name, cell);
      return cell;
    }
    has(name) {
      return this.cells.has(name) || (this.parent ? this.parent.has(name) : false);
    }
    cellFor(name, line, forAssign = false) {
      if (this.cells.has(name)) return this.cells.get(name);
      if (this.parent) return this.parent.cellFor(name, line, forAssign);
      if (forAssign) {
        throw new PulseError(
          `Cannot assign to undeclared variable '${name}'. Declare it first with let or const.`,
          line
        );
      }
      throw new PulseError(
        `Unknown variable '${name}'. Declare it with let or assign it first.`,
        line
      );
    }
    lookup(name, line) {
      return this.cellFor(name, line, false).read(line);
    }
    assign(name, value, line) {
      this.cellFor(name, line, true).write(value, line);
    }
    releaseLocals() {
      for (const cell of this.cells.values()) cell.release();
    }
  }

  class Interpreter {
    constructor(graphicsDevice, files, options) {
      this.globals = new Environment();
      this.output = [];
      this.classes = new Map();
      this.enums = new Map();
      this.random = makeRandom(20261213);
      this.graphics = new GraphicsState(graphicsDevice || null);
      this.files = files || createFileSystem();
      this.netGet = options && typeof options.netGet === "function" ? options.netGet : null;
      this.netHandles = new Map();
      this.nextNetHandle = 1000;
      this.cBlocks = new Map();
      this.cPointerIds = new WeakMap();
      this.nextCBlock = 1n;
      this.introspect();
    }

    /* ----------------------------- classes ---------------------------- */

    introspect() {
      // The IDE uses these to offer help; they change no behaviour.
      this.methods = BUILTIN_METHODS;
    }

    run(statements) {
      this.declareClasses(statements);
      for (const statement of statements) {
        this.execute(statement, this.globals);
      }
    }

    declareClasses(statements) {
      for (const statement of statements) {
        if (statement.type === "class") {
          this.classes.set(statement.name, new PulseClass(statement));
        } else if (statement.type === "enum") {
          const values = new PulseDict();
          let counter = 0;
          for (const member of statement.members) {
            if (member.value) {
              const value = this.evaluate(member.value, this.globals);
              values.set(member.name, value);
              counter = typeof value === "number" ? value + 1 : counter + 1;
            } else {
              values.set(member.name, counter);
              counter += 1;
            }
          }
          this.enums.set(statement.name, values);
        }
      }
    }

    /* ---------------------------- execution --------------------------- */

    execute(statement, env) {
      switch (statement.type) {
        case "declare": {
          if (env === this.globals && statement.storage === "stack") {
            throw new PulseError("Runtime error: stack storage is only available inside functions.", statement.line);
          }
          if (statement.names.length === 1 && statement.values.length === 1 &&
              statement.values[0].type === "unary" && statement.values[0].operator === "*") {
            const pointer = this.evaluate(statement.values[0].operand, env);
            if (!(pointer instanceof PulsePointer)) {
              throw new PulseError("Runtime error: dereference requires a valid memory address.", statement.line);
            }
            env.defineAlias(statement.names[0], pointer, !statement.mutable);
            return;
          }
          let value;
          if (statement.values.length === 0) {
            value = null;
          } else if (statement.values.length === 1) {
            value = this.evaluate(statement.values[0], env);
          } else {
            value = new PulseTuple(statement.values.map((item) => this.evaluate(item, env)));
          }
          if (statement.declaredType) {
            const fixed = /^(.+)\[(\d+)\]$/.exec(statement.declaredType);
            if (fixed) {
              const required = Number(fixed[2]);
              const items = Array.isArray(value) ? value : (value instanceof PulseTuple ? value.items : null);
              if (!items || items.length !== required) {
                throw new PulseError(
                  `Runtime error: fixed-size array ${statement.declaredType} requires ${required} item(s), but received ${items ? items.length : 0}.`,
                  statement.line
                );
              }
            }
          }
          const heap = statement.storage === "heap";
          if (statement.names.length === 1) {
            env.define(statement.names[0], value, !statement.mutable, { heap });
          } else if (value instanceof PulseTuple) {
            statement.names.forEach((name, index) => {
              env.define(name, value.items[index], !statement.mutable, { heap });
            });
          } else {
            statement.names.forEach((name) => env.define(name, value, !statement.mutable, { heap }));
          }
          return;
        }

        case "function": {
          env.define(statement.name, new PulseFunction(statement, env), false);
          return;
        }

        case "class": {
          return;
        }

        case "enum": {
          env.define(statement.name, this.enums.get(statement.name), true);
          return;
        }

        case "expression": {
          this.lastCallWasUser = false;
          const value = this.evaluate(statement.expression, env);
          // A standalone call to a user function or a class method shows its
          // value. Built-in methods do not.
          if (this.lastCallWasUser && value !== null) {
            this.output.push(displayText(value));
          }
          return;
        }

        case "assign": {
          this.assign(statement, env);
          return;
        }

        case "multiassign": {
          const values = statement.values.map((item) => this.evaluate(item, env));
          const resolved = values.length === 1 ? values[0] : new PulseTuple(values);
          const targets = statement.targets;
          if (resolved instanceof PulseTuple && resolved.items.length === targets.length) {
            targets.forEach((target, index) => {
              this.store(target, resolved.items[index], env, true);
            });
          } else {
            targets.forEach((target) => this.store(target, resolved, env, true));
          }
          return;
        }

        case "if": {
          for (const branch of statement.branches) {
            if (truthy(this.evaluate(branch.condition, env))) {
              this.executeBlock(branch.body, env);
              if (statement.outputName) this.setBranchName(statement.outputName, true, env);
              return;
            }
          }
          if (statement.outputName) this.setBranchName(statement.outputName, false, env);
          this.executeBlock(statement.elseBody, env);
          return;
        }

        case "while": {
          while (truthy(this.evaluate(statement.condition, env))) {
            try {
              this.executeBlock(statement.body, env);
            } catch (error) {
              if (error instanceof BreakSignal) break;
              if (error instanceof ContinueSignal) continue;
              throw error;
            }
          }
          return;
        }

        case "for": {
          const items = this.iterableItems(this.evaluate(statement.iterable, env), statement.line);
          const fresh = !env.has(statement.variable);
          for (const item of items) {
            if (fresh && !env.has(statement.variable)) {
              env.define(statement.variable, item, false);
            } else {
              env.assign(statement.variable, item);
            }
            try {
              this.executeBlock(statement.body, env);
            } catch (error) {
              if (error instanceof BreakSignal) break;
              if (error instanceof ContinueSignal) continue;
              throw error;
            }
          }
          return;
        }

        case "break":
          throw new BreakSignal();
        case "continue":
          throw new ContinueSignal();

        case "return": {
          const values = statement.values.map((item) => this.evaluate(item, env));
          if (values.length === 0) throw new ReturnSignal(null);
          if (values.length === 1) throw new ReturnSignal(values[0]);
          throw new ReturnSignal(new PulseTuple(values));
        }

        case "try": {
          let failure = null;
          try {
            this.executeBlock(statement.tryBody, env);
          } catch (error) {
            if (error instanceof PulseError) failure = error;
            else throw error;
          }
          if (failure) {
            if (env.has(statement.errorName)) {
              env.assign(statement.errorName, failure.message);
            } else {
              env.define(statement.errorName, failure.message, false);
            }
            this.executeBlock(statement.catchBody, env);
          }
          if (statement.finallyBody.length > 0) {
            this.executeBlock(statement.finallyBody, env);
          }
          return;
        }

        case "defer": {
          if (env.deferred) env.deferred.push(statement.body);
          return;
        }

        case "noop":
          return;

        default:
          throw new PulseError(`The preview does not understand statement '${statement.type}'.`);
      }
    }

    executeBlock(statements, env) {
      for (const statement of statements) this.execute(statement, env);
    }

    // A loop can walk a collection or a class that has next(), the same way
    // the compiler does.
    iterableItems(value, line) {
      if (value instanceof PulseObject) {
        const iterMethod = this.findMethod(value.className, "iter");
        const source = iterMethod ? this.invokeMethod(iterMethod, value, [], line) : value;
        if (source instanceof PulseObject && this.findMethod(source.className, "next")) {
          const items = [];
          for (let guard = 0; guard < 1000000; guard += 1) {
            const next = this.invokeMethod(this.findMethod(source.className, "next"), source, [], line);
            if (next === null) break;
            items.push(next);
          }
          return items;
        }
      }
      return asList(value);
    }

    setBranchName(name, value, env) {
      if (env.has(name)) env.assign(name, value);
      else env.define(name, value, false);
    }



    assign(statement, env) {
      const target = statement.target;
      let value;

      if (statement.operator === "=") {
        value = this.evaluate(statement.value, env);
      } else {
        const current = this.readTarget(target, env);
        const right = this.evaluate(statement.value, env);
        const operator = statement.operator.slice(0, -1);
        value = this.binary(operator, current, right, statement.line);
      }
      this.store(target, value, env);
    }

    readTarget(target, env) {
      return this.evaluate(target, env);
    }

    store(target, value, env, mayCreate = false) {
      if (target.type === "variable") {
        if (mayCreate && !env.has(target.name)) {
          env.define(target.name, value, false);
          return;
        }
        env.assign(target.name, value, target.line);
        return;
      }
      if (target.type === "index") {
        const object = this.evaluate(target.object, env);
        const index = this.evaluate(target.index, env);
        if (Array.isArray(object)) {
          let position = index;
          if (position < 0) position += object.length;
          if (position < 0 || position >= object.length) {
            throw new PulseError("Runtime error: collection index out of range.", target.line);
          }
          object[position] = value;
          return;
        }
        if (object instanceof PulseDict) {
          object.set(asDictKey(index), value);
          return;
        }
        if (object instanceof PulseObject) {
          object.fields.set(String(index), value);
          return;
        }
        throw new PulseError(`Cannot use an index to change ${typeName(object)}.`, target.line);
      }
      if (target.type === "member") {
        const object = this.evaluate(target.object, env);
        if (object instanceof PulseObject) {
          if (object.fields.has(target.name)) {
            const info = object.fields.get(target.name);
            if (info && info.constant) {
              throw new PulseError(
                `Runtime error: cannot change constant '${target.name}'.`,
                target.line
              );
            }
          }
          object.fields.set(target.name, value);
          object.activeMember = target.name;
          return;
        }
        throw new PulseError(`Cannot set field '${target.name}' on ${typeName(object)}.`, target.line);
      }
      throw new PulseError("This is not a place where a value can go.", target.line);
    }

    addressOf(node, env) {
      if (node.type === "variable") {
        const cell = env.cellFor(node.name, node.line);
        return new PulsePointer({ kind: "cell", cell });
      }
      if (node.type === "index") {
        const index = this.evaluate(node.index, env);
        if (typeof index !== "number" || !Number.isInteger(index)) {
          throw new PulseError("Runtime error: an array pointer needs a whole number index.", node.line);
        }
        let baseCell = null;
        let array;
        if (node.object.type === "variable") {
          baseCell = env.cellFor(node.object.name, node.line);
          array = baseCell.read(node.line);
        } else {
          array = this.evaluate(node.object, env);
        }
        if (!Array.isArray(array) && !(array instanceof PulseTuple)) {
          throw new PulseError("Runtime error: pointer does not refer to an array.", node.line);
        }
        const items = Array.isArray(array) ? array : array.items;
        let position = index;
        if (position < 0) position += items.length;
        if (position < 0 || position >= items.length) {
          throw new PulseError("Runtime error: pointer is outside the array bounds.", node.line);
        }
        return new PulsePointer({ kind: "item", cell: baseCell, array, index: position });
      }
      throw new PulseError("Address-of needs a variable or a list item.", node.line);
    }

    offsetPointer(pointer, amount, line) {
      if (!(pointer instanceof PulsePointer) || pointer.target.kind !== "item") {
        throw new PulseError("Runtime error: pointer arithmetic needs an array item pointer.", line);
      }
      if (!Number.isInteger(amount)) {
        throw new PulseError("Runtime error: pointer arithmetic needs a whole number.", line);
      }
      if (!pointerIsValid(pointer)) {
        throw new PulseError("Runtime error: invalid memory address (points to freed memory).", line);
      }
      const target = pointer.target;
      const items = Array.isArray(target.array) ? target.array : target.array.items;
      const index = target.index + amount;
      if (index < 0 || index >= items.length) {
        throw new PulseError("Runtime error: pointer is outside the array bounds.", line);
      }
      return new PulsePointer({ kind: "item", cell: target.cell, array: target.array, index });
    }

    overloadEquals(left, right, line) {
      if (!(left instanceof PulseObject)) return undefined;
      const method = this.findMethod(left.className, "equals");
      if (!method) return undefined;
      const result = this.invokeMethod(method, left, [{ name: null, value: right }], line);
      return truthy(result);
    }

    /* ----------------------------- evaluation ------------------------- */

    evaluate(node, env) {
      switch (node.type) {
        case "number":
        case "string":
        case "boolean":
          return node.value;
        case "none":
          return null;
        case "fstring":
          return this.fstring(node, env);
        case "variable":
          return this.lookupName(node.name, env, node.line);
        case "list": {
          const items = node.items.map((item) => this.evaluate(item, env));
          return items;
        }
        case "tuple":
          return new PulseTuple(node.items.map((item) => this.evaluate(item, env)));
        case "set": {
          const set = new PulseSet();
          for (const item of node.items) set.set.add(this.evaluate(item, env));
          return set;
        }
        case "dict": {
          const dict = new PulseDict();
          for (const entry of node.entries) {
            dict.set(asDictKey(this.evaluate(entry.key, env)), this.evaluate(entry.value, env));
          }
          return dict;
        }
        case "binary":
          return this.binaryNode(node, env);
        case "unary": {
          if (node.operator === "&") return this.addressOf(node.operand, env);
          if (node.operator === "*") {
            const pointer = this.evaluate(node.operand, env);
            return readPointerValue(pointer, node.line);
          }
          const value = this.evaluate(node.operand, env);
          if (node.operator === "-") {
            if (typeof value !== "number") {
              throw new PulseError("Runtime error: unary - requires a number.", node.line);
            }
            return -value;
          }
          if (node.operator === "not") return !truthy(value);
          if (node.operator === "~") return ~toInt(value, node.line);
          throw new PulseError(`Unknown unary operator '${node.operator}'.`);
        }
        case "index": {
          const object = this.evaluate(node.object, env);
          const index = this.evaluate(node.index, env);
          return this.indexValue(object, index, node.line);
        }
        case "slice":
          return this.sliceValue(node, env);
        case "member":
          return this.memberValue(node, env);
        case "call":
          return this.callNode(node, env);
        case "comprehension": {
          const items = asList(this.evaluate(node.iterable, env));
          const results = [];
          const fresh = !env.has(node.variable);
          for (const item of items) {
            if (fresh && !env.has(node.variable)) env.define(node.variable, item, false);
            else env.assign(node.variable, item);
            if (node.condition && !truthy(this.evaluate(node.condition, env))) continue;
            results.push(this.evaluate(node.expression, env));
          }
          return results;
        }
        case "lambda":
          return new PulseFunction(node, env);
        case "new":
          return this.construct(node, env);
        default:
          throw new PulseError(`The preview does not understand '${node.type}'.`);
      }
    }

    lookupName(name, env, line) {
      if (env.has(name)) return env.lookup(name, line);
      if (this.enums.has(name)) return this.enums.get(name);
      if (this.classes.has(name)) return this.classes.get(name);
      if (name === "print") {
        throw new PulseError("Unknown function 'print'.", line);
      }
      throw new PulseError(
        `Unknown variable '${name}'. Declare it with let or assign it first.`,
        line
      );
    }

    fstring(node, env) {
      let text = "";
      let index = 0;
      const raw = node.raw;
      while (index < raw.length) {
        const ch = raw[index];
        if (ch === "{" && raw[index + 1] === "{") {
          text += "{";
          index += 2;
          continue;
        }
        if (ch === "}" && raw[index + 1] === "}") {
          text += "}";
          index += 2;
          continue;
        }
        if (ch === "{") {
          let depth = 1;
          let end = index + 1;
          while (end < raw.length && depth > 0) {
            if (raw[end] === "{") depth += 1;
            if (raw[end] === "}") depth -= 1;
            end += 1;
          }
          const source = raw.slice(index + 1, end - 1);
          const parser = new Parser(lex(source));
          const expression = parser.expression();
          text += toText(this.evaluate(expression, env));
          index = end;
          continue;
        }
        text += ch;
        index += 1;
      }
      return text;
    }

    binaryNode(node, env) {
      if (node.operator === "and") {
        const left = this.evaluate(node.left, env);
        if (!truthy(left)) return false;
        return truthy(this.evaluate(node.right, env));
      }
      if (node.operator === "or") {
        const left = this.evaluate(node.left, env);
        if (truthy(left)) return true;
        return truthy(this.evaluate(node.right, env));
      }
      const left = this.evaluate(node.left, env);
      const right = this.evaluate(node.right, env);
      return this.binary(node.operator, left, right, node.line);
    }

    binary(operator, left, right, line) {
      if (left instanceof PulsePointer && (operator === "+" || operator === "-") && typeof right === "number") {
        return this.offsetPointer(left, operator === "+" ? right : -right, line);
      }
      switch (operator) {
        case "+":
          if (typeof left === "string" && typeof right === "string") return left + right;
          if (typeof left === "number" && typeof right === "number") return left + right;
          if (Array.isArray(left) && Array.isArray(right)) return left.concat(right);
          if (left instanceof PulseObject || right instanceof PulseObject) {
            return this.overload("+", left, right, line);
          }
          throw new PulseError("Runtime error: operator + requires a number.", line);
        case "-":
          return this.arithmetic("-", left, right, line, (a, b) => a - b);
        case "*":
          if (typeof left === "string" && typeof right === "number") {
            return left.repeat(Math.max(0, Math.floor(right)));
          }
          return this.arithmetic("*", left, right, line, (a, b) => a * b);
        case "/":
          if (typeof left === "number" && typeof right === "number") {
            if (right === 0) throw new PulseError("Runtime error: division by zero.", line);
            return left / right;
          }
          throw new PulseError("Runtime error: operator / requires a number.", line);
        case "//":
          if (typeof left === "number" && typeof right === "number") {
            if (right === 0) throw new PulseError("Runtime error: division by zero.", line);
            return Math.floor(left / right);
          }
          throw new PulseError("Runtime error: operator // requires a number.", line);
        case "%":
          if (typeof left === "number" && typeof right === "number") {
            if (right === 0) throw new PulseError("Runtime error: division by zero.", line);
            return ((left % right) + right) % right;
          }
          throw new PulseError("Runtime error: operator % requires a number.", line);
        case "**":
          if (typeof left === "number" && typeof right === "number") {
            return Math.pow(left, right);
          }
          throw new PulseError("Runtime error: operator ** requires a number.", line);
        case "==": {
          const overloaded = this.overloadEquals(left, right, line);
          return overloaded === undefined ? valuesEqual(left, right) : overloaded;
        }
        case "!=": {
          const overloaded = this.overloadEquals(left, right, line);
          return overloaded === undefined ? !valuesEqual(left, right) : !overloaded;
        }
        case "<":
        case "<=":
        case ">":
        case ">=":
          return compare(operator, left, right, line);
        case "contains":
          return containsValue(left, right, line);
        case "&":
          return toInt(left, line) & toInt(right, line);
        case "|":
          return toInt(left, line) | toInt(right, line);
        case "^":
          return toInt(left, line) ^ toInt(right, line);
        case "<<":
          return toInt(left, line) << toInt(right, line);
        case ">>":
          return toInt(left, line) >> toInt(right, line);
        default:
          throw new PulseError(`Unknown operator '${operator}'.`, line);
      }
    }

    arithmetic(operator, left, right, line, action) {
      if (typeof left === "number" && typeof right === "number") {
        return action(left, right);
      }
      if ((left instanceof PulseObject || right instanceof PulseObject)) {
        return this.overload(operator, left, right, line);
      }
      throw new PulseError(`Runtime error: operator ${operator} requires a number.`, line);
    }

    overload(operator, left, right, line) {
      const methodNames = {
        "+": "add", "-": "subtract", "*": "multiply", "/": "divide",
        "//": "floor_divide", "%": "modulo", "**": "power",
      };
      const methodName = methodNames[operator];
      if (left instanceof PulseObject && methodName) {
        const method = this.findMethod(left.className, methodName);
        if (method) {
          const result = this.invokeMethod(method, left, [
            { name: null, value: right },
          ], line);
          return result;
        }
      }
      throw new PulseError(
        `Operator overload for '${operator}' is not supported in the browser preview.`,
        line
      );
    }

    indexValue(object, index, line) {
      if (typeof index !== "number") {
        if (object instanceof PulseDict) {
          if (!object.has(asDictKey(index))) {
            throw new PulseError(`Key '${toText(index)}' is not in this dictionary.`, line);
          }
          return object.get(asDictKey(index));
        }
        throw new PulseError("An index must be a number for this value.", line);
      }
      if (Array.isArray(object)) {
        let position = index;
        if (position < 0) position += object.length;
        if (position < 0 || position >= object.length || !Number.isInteger(position)) {
          throw new PulseError("Runtime error: collection index out of range.", line);
        }
        return object[position];
      }
      if (object instanceof PulseTuple) {
        let position = index;
        if (position < 0) position += object.items.length;
        if (position < 0 || position >= object.items.length) {
          throw new PulseError("Runtime error: collection index out of range.", line);
        }
        return object.items[position];
      }
      if (typeof object === "string") {
        let position = index;
        if (position < 0) position += object.length;
        if (position < 0 || position >= object.length) {
          throw new PulseError("Runtime error: string index out of range.", line);
        }
        return object[position];
      }
      if (object instanceof PulseDict) {
        return this.indexValue(object, String(index), line);
      }
      throw new PulseError(`Cannot index ${typeName(object)}.`, line);
    }

    sliceValue(node, env) {
      const object = this.evaluate(node.object, env);
      const start = node.start ? this.evaluate(node.start, env) : null;
      const stop = node.stop ? this.evaluate(node.stop, env) : null;
      const step = node.step ? this.evaluate(node.step, env) : 1;
      if (step === 0) {
        throw new PulseError("Runtime error: a slice step cannot be zero.", node.line);
      }
      const items = typeof object === "string" ? [...object] : asList(object);
      const positions = slicePositions(items.length, start, stop, step);
      const result = positions.map((position) => items[position]);
      if (typeof object === "string") return result.join("");
      if (object instanceof PulseTuple) return new PulseTuple(result);
      return result;
    }

    memberValue(node, env) {
      const object = this.evaluate(node.object, env);
      const name = node.name;

      if (object instanceof PulseObject) {
        if (object.fields.has(name)) {
          const info = object.fields.get(name);
          return info && Object.prototype.hasOwnProperty.call(info, "value") ? info.value : info;
        }
        return new BoundMethod(object, name);
      }
      if (object instanceof PulseDict) {
        if (object.has(name)) return object.get(name);
        return new BoundMethod(object, name);
      }
      if (object instanceof PulseClass) {
        return new BoundMethod(object, name);
      }
      if (object instanceof PulseIterator) {
        return new BoundMethod(object, name);
      }
      if (typeof object === "string" || Array.isArray(object) ||
          object instanceof PulseTuple || object instanceof PulseSet) {
        return new BoundMethod(object, name);
      }
      throw new PulseError(
        `Cannot read '${name}' from ${typeName(object)}.`,
        node.line
      );
    }

    findMethod(className, methodName) {
      const pulseClass = this.classes.get(className);
      if (!pulseClass) return null;
      return pulseClass.node.methods.find((method) => method.name === methodName) || null;
    }

    construct(node, env) {
      const pulseClass = this.classes.get(node.className);
      if (!pulseClass) {
        if (this.enums.has(node.className)) {
          throw new PulseError(
            `Enum '${node.className}' is a set of names. Write ${node.className}.member.`,
            node.line
          );
        }
        throw new PulseError(`Unknown class '${node.className}'.`, node.line);
      }

      const definition = pulseClass.node;
      const fields = new Map();
      const object = new PulseObject(node.className, fields);
      const args = node.args.map((arg) => this.evaluate(arg.value, env));

      if (definition.kind === "union") {
        const memberName = args[0];
        if (typeof memberName !== "string") {
          throw new PulseError(
            "A union needs the member name as its first argument.",
            node.line
          );
        }
        for (const field of definition.fields) {
          fields.set(field.name, {
            value: field.value ? this.evaluate(field.value, env) : null,
            constant: !field.mutable,
          });
        }
        if (!fields.has(memberName)) {
          throw new PulseError(`Union '${node.className}' has no member '${memberName}'.`);
        }
        fields.get(memberName).value = args.length > 1 ? args[1] : null;
        object.activeMember = memberName;
        return object;
      }

      definition.fields.forEach((field, index) => {
        const value = index < args.length
          ? args[index]
          : (field.value ? this.evaluate(field.value, env) : null);
        fields.set(field.name, { value, constant: !field.mutable });
      });

      return object;
    }

    inlineCCall(source, env, line) {
      let compiled;
      try {
        compiled = compileInlineC(source);
      } catch (error) {
        throw new PulseError(
          `Runtime error: inline_c could not compile this C code: ${error.message}`,
          line
        );
      }
      const runtime = makeInlineRuntime(this, env, line);
      try {
        compiled(runtime);
      } catch (error) {
        if (error instanceof PulseError) throw error;
        throw new PulseError(`Runtime error: inline_c failed: ${error.message}`, line);
      }
      return null;
    }

    memoryFree(raw, env, line) {
      if (raw.type === "variable") {
        const cell = env.cellFor(raw.name, line);
        const value = cell.read(line);
        if (value instanceof PulsePointer) {
          freePointerValue(value, line);
        } else {
          cell.alive = false;
          cell.value = null;
          cell.alias = null;
        }
        return null;
      }
      const value = this.evaluate(raw, env);
      if (value instanceof PulsePointer) {
        freePointerValue(value, line);
        return null;
      }
      throw new PulseError(
        "Runtime error: free(value) expects a memory address; use free(variable) to remove a variable.",
        line
      );
    }

    /* ------------------------------ calls ----------------------------- */

    callNode(node, env) {
      // Method call: obj.method(args)
      if (node.callee.type === "member") {
        // math.sqrt(...) and the other tool groups.
        const object = node.callee.object;
        // A local variable wins over a tool group, as it does in real Pulse.
        // The ml library has a parameter called `net`, and `net` is also the
        // name of the network tool group.
        if (object.type === "variable" && NAMESPACES.has(object.name) && !env.has(object.name)) {
          if (object.name === "memory" && node.callee.name === "free" && node.args.length === 1 && !node.args[0].name) {
            return this.memoryFree(node.args[0].value, env, node.line);
          }
          return this.namespaceCall(`${object.name}.${node.callee.name}`, node.args.map(
            (arg) => ({ name: arg.name, value: this.evaluate(arg.value, env) })
          ), node.line);
        }
        const receiver = this.evaluate(object, env);
        const name = node.callee.name;
        const args = node.args.map((arg) => ({ name: arg.name, value: this.evaluate(arg.value, env) }));

        if (receiver instanceof PulseObject) {
          const method = this.findMethod(receiver.className, name);
          if (method) return this.invokeMethod(method, receiver, args, node.line);
          const field = receiver.fields.get(name);
          if (field) {
            const callable = field.value;
            if (callable instanceof PulseFunction) {
              return this.callFunction(callable, args, node.line);
            }
          }
          throw new PulseError(
            `Class '${receiver.className}' has no method '${name}'.`,
            node.line
          );
        }

        if (receiver instanceof PulseClass) {
          const method = receiver.node.methods.find((item) => item.name === name);
          if (!method) {
            throw new PulseError(`Class '${receiver.name}' has no method '${name}'.`, node.line);
          }
          return this.invokeStatic(receiver, method, args, node.line);
        }

        const answer = this.builtinMethod(receiver, name, args, node.line);
        // A built-in method does not count as the statement's own call, so
        // items.append(work(x)) stays quiet.
        this.lastCallWasUser = false;
        return answer;
      }

      // Function-style names: output(...), math.sqrt(...), f(...)
      if (node.callee.type === "variable") {
        const name = node.callee.name;
        const args = node.args.map((arg) => ({ name: arg.name, value: this.evaluate(arg.value, env) }));

        if (name.includes(".")) {
          return this.namespaceCall(name, args, node.line);
        }
        if (name === "output") {
          return this.outputCall(args);
        }
        if (name === "error") {
          if (args.length < 1) throw new PulseError("error() needs a message.", node.line);
          throw new PulseError(toText(args[0].value), node.line);
        }
        if (name === "iter") {
          if (args.length !== 1) throw new PulseError("iter() takes one value.", node.line);
          return new PulseIterator(asList(args[0].value).slice());
        }
        if (name === "next") {
          const iterator = args[0] ? args[0].value : null;
          if (!(iterator instanceof PulseIterator)) {
            throw new PulseError("next() needs an iterator from iter().", node.line);
          }
          if (iterator.index >= iterator.items.length) {
            if (args.length > 1) return args[1].value;
            throw new PulseError(
              "Runtime error: iterator is exhausted. Supply a default to next(iterator, default).",
              node.line
            );
          }
          return iterator.items[iterator.index++];
        }
        if (name === "range") {
          const numbers = [];
          const values = args.map((arg) => arg.value);
          let start = 0;
          let stop = 0;
          let step = 1;
          if (values.length === 1) [stop] = values;
          else if (values.length === 2) [start, stop] = values;
          else if (values.length === 3) [start, stop, step] = values;
          else throw new PulseError("range() takes one, two or three numbers.", node.line);
          if (step === 0) throw new PulseError("range() step cannot be zero.", node.line);
          if (stop > start && step > 0) {
            for (let n = start; n < stop; n += step) numbers.push(n);
          } else if (stop < start && step < 0) {
            for (let n = start; n > stop; n += step) numbers.push(n);
          }
          return new PulseIterator(numbers);
        }
        if (name === "comptime") {
          return args.length ? args[0].value : null;
        }
        if (name === "inline_c") {
          if (node.args.length !== 1) throw new PulseError("inline_c takes one text value.", node.line);
          return this.inlineCCall(args[0] ? args[0].value : "", env, node.line);
        }
        if (name === "inline_asm") {
          if (node.args.length !== 1) throw new PulseError("inline_asm takes one text value.", node.line);
          const instructions = String(args[0] ? args[0].value : "").trim();
          if (instructions !== "nop") {
            throw new PulseError(
              "Runtime error: inline_asm can only skip with nop here. A browser cannot run machine instructions.",
              node.line
            );
          }
          return null;
        }
        if (name === "c.include") return null;
        if (name === "input" || name.startsWith("input.")) {
          return this.inputCall(name, args, node.line);
        }

        const pulseFunction = env.has(name) ? env.lookup(name, node.line) : null;
        if (pulseFunction instanceof PulseFunction) {
          return this.callFunction(pulseFunction, args, node.line);
        }
        if (pulseFunction instanceof PulseClass) {
          return this.construct({ className: name, args: node.args, line: node.line }, env);
        }
        throw new PulseError(`Unknown function '${name}'.`, node.line);
      }

      // Any other callee: evaluate and call if it is a lambda value.
      const callable = this.evaluate(node.callee, env);
      const args = node.args.map((arg) => ({ name: arg.name, value: this.evaluate(arg.value, env) }));
      if (callable instanceof PulseFunction) return this.callFunction(callable, args, node.line);
      throw new PulseError("This value is not a function.", node.line);
    }

    outputCall(args) {
      const text = args.map((arg) => displayText(arg.value)).join(" ");
      this.output.push(text);
      this.lastCallWasUser = false;
      return null;
    }

    inputCall(name, args, line) {
      const prompt = args.length ? toText(args[0].value) : "";
      if (typeof globalThis !== "object" || typeof globalThis.prompt !== "function") {
        throw new PulseError(`input() is not available here.`, line);
      }
      const answer = globalThis.prompt(prompt);
      if (answer === null) throw new PulseError("Input was cancelled.", line);
      if (name === "input") return answer;
      if (name === "input.integer") {
        const value = Number(answer.trim());
        if (!Number.isFinite(value)) throw new PulseError("That is not a whole number.", line);
        return Math.trunc(value);
      }
      if (name === "input.float") {
        const value = Number(answer.trim());
        if (!Number.isFinite(value)) throw new PulseError("That is not a number.", line);
        return value;
      }
      const lower = answer.trim().toLowerCase();
      if (["true", "yes", "1"].includes(lower)) return true;
      if (["false", "no", "0"].includes(lower)) return false;
      throw new PulseError("Write true/false, yes/no, or 1/0.", line);
    }

    callFunction(pulseFunction, args, line) {
      this.lastCallWasUser = true;
      const node = pulseFunction.node;
      const env = new Environment(pulseFunction.closure);
      env.deferred = [];

      const positionals = [];
      const named = new Map();
      for (const arg of args) {
        if (arg.name) named.set(arg.name, arg.value);
        else positionals.push(arg.value);
      }

      let position = 0;
      for (const parameter of node.parameters) {
        let value;
        if (named.has(parameter.name)) {
          value = named.get(parameter.name);
        } else if (position < positionals.length) {
          value = positionals[position++];
        } else if (parameter.defaultValue) {
          value = this.evaluate(parameter.defaultValue, pulseFunction.closure);
        } else {
          value = null;
        }
        env.define(parameter.name, value, false);
      }
      if (node.variadic) {
        env.define(node.variadic, positionals.slice(position), false);
      }

      try {
        if (node.body instanceof Array) {
          this.executeBlock(node.body, env);
          return null;
        }
        // lambda
        return this.evaluate(node.body, env);
      } catch (error) {
        if (error instanceof ReturnSignal) return error.value;
        throw error;
      } finally {
        try {
          while (env.deferred && env.deferred.length > 0) {
            const body = env.deferred.pop();
            this.executeBlock(body, env);
          }
        } finally {
          env.releaseLocals();
        }
      }
    }

    invokeMethod(method, receiver, args, line) {
      this.lastCallWasUser = true;
      const env = new Environment(this.globals);
      env.deferred = [];
      const parameters = method.parameters.slice();
      if (parameters.length > 0 && parameters[0].name === "this") {
        env.define("this", receiver, false);
        parameters.shift();
      }
      const positionals = args.filter((arg) => !arg.name).map((arg) => arg.value);
      const named = new Map(args.filter((arg) => arg.name).map((arg) => [arg.name, arg.value]));
      let position = 0;
      for (const parameter of parameters) {
        let value;
        if (named.has(parameter.name)) value = named.get(parameter.name);
        else if (position < positionals.length) value = positionals[position++];
        else if (parameter.defaultValue) value = this.evaluate(parameter.defaultValue, env);
        else value = null;
        env.define(parameter.name, value, false);
      }
      if (method.variadic) env.define(method.variadic, positionals.slice(position), false);
      try {
        this.executeBlock(method.body, env);
        return null;
      } catch (error) {
        if (error instanceof ReturnSignal) return error.value;
        throw error;
      } finally {
        try {
          while (env.deferred && env.deferred.length > 0) {
            const body = env.deferred.pop();
            this.executeBlock(body, env);
          }
        } finally {
          env.releaseLocals();
        }
      }
    }

    invokeStatic(pulseClass, method, args, line) {
      const env = new Environment(this.globals);
      env.deferred = [];
      const positionals = args.filter((arg) => !arg.name).map((arg) => arg.value);
      const named = new Map(args.filter((arg) => arg.name).map((arg) => [arg.name, arg.value]));
      let position = 0;
      for (const parameter of method.parameters) {
        let value;
        if (named.has(parameter.name)) value = named.get(parameter.name);
        else if (position < positionals.length) value = positionals[position++];
        else if (parameter.defaultValue) value = this.evaluate(parameter.defaultValue, env);
        else value = null;
        env.define(parameter.name, value, false);
      }
      if (method.variadic) env.define(method.variadic, positionals.slice(position), false);
      try {
        this.executeBlock(method.body, env);
        return null;
      } catch (error) {
        if (error instanceof ReturnSignal) return error.value;
        throw error;
      } finally {
        try {
          while (env.deferred && env.deferred.length > 0) {
            const body = env.deferred.pop();
            this.executeBlock(body, env);
          }
        } finally {
          env.releaseLocals();
        }
      }
    }

    /* --------------------------- namespaces --------------------------- */

    namespaceCall(name, args, line) {
      const [group, member] = name.split(".");
      const values = args.map((arg) => arg.value);

      if (group === "math") return mathCall(member, values, line);
      if (group === "text") return textCall(member, values, line);
      if (group === "json") return jsonCall(member, values, line);
      if (group === "path") return pathCall(member, values, line);
      if (group === "random") return randomCall(this.random, member, values, line);
      if (group === "graphics") return graphicsCall(this.graphics, member, values, line);
      if (group === "time") {
        if (member === "now") return Math.floor(Date.now() / 1000);
        if (member === "milliseconds") return Date.now();
        if (member === "clock") {
          return (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
        }
        if (member === "wait") {
          if (values.length > 1) {
            throw new PulseError("time.wait takes zero or one number.", line);
          }
          let seconds = 1;
          if (values.length === 1) {
            if (typeof values[0] !== "number" || !Number.isFinite(values[0])) {
              throw new PulseError("Runtime error: time.wait needs a number of seconds that is zero or more.", line);
            }
            seconds = values[0];
          }
          if (seconds < 0) {
            throw new PulseError("Runtime error: time.wait needs a number of seconds that is zero or more.", line);
          }
          if (seconds > 86400) {
            throw new PulseError("Runtime error: time.wait is limited to one day.", line);
          }
          busyWait(seconds * 1000);
          return null;
        }
      }
      if (group === "file") return fileCall(this.files, member, values, line);
      if (group === "directory") return directoryCall(this.files, member, values, line);
      if (group === "net") return netCall(this, member, values, line);
      if (group === "memory") {
        if (member === "read") {
          if (values.length !== 1) throw new PulseError("memory.read takes one memory address.", line);
          return readPointerValue(values[0], line);
        }
        if (member === "write") {
          if (values.length !== 2) throw new PulseError("memory.write takes a memory address and a value.", line);
          writePointerValue(values[0], values[1], line);
          return null;
        }
        if (member === "copy" || member === "move") {
          if (values.length !== 2) throw new PulseError(`memory.${member} takes a destination and a source address.`, line);
          const copied = readPointerValue(values[1], line);
          writePointerValue(values[0], copied, line);
          return null;
        }
        if (member === "free") {
          if (values.length !== 1) throw new PulseError("memory.free takes one memory address.", line);
          freePointerValue(values[0], line);
          return null;
        }
        throw new PulseError(`Unknown tool 'memory.${member}'.`, line);
      }
      if (group === "init") return initCall(member, values, line);
      if (group === "c") {
        if (member === "include") {
          if (values.length !== 1) throw new PulseError("c.include takes one header name.", line);
          return null;
        }
        throw new PulseError(`Unknown tool 'c.${member}'.`, line);
      }
      if (group === "comptime") {
        throw new PulseError(
          `${name} ${NOT_IN_PREVIEW}. Use the real Pulse compiler for this.`,
          line
        );
      }
      throw new PulseError(`Unknown tool '${name}'.`, line);
    }

    /* ------------------------- built-in methods ------------------------ */

    builtinMethod(receiver, name, args, line) {
      const values = args.map((arg) => arg.value);
      const method = BUILTIN_METHODS[name];
      if (!method) {
        throw new PulseError(
          `Cannot determine the class of this object, and the method '.${name}()' is not a supported built-in method.`,
          line
        );
      }
      return method(receiver, values, line);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Helper maths                                                       */
  /* ------------------------------------------------------------------ */

  function toInt(value, line) {
    if (typeof value === "number") return Math.trunc(value) | 0;
    if (typeof value === "boolean") return value ? 1 : 0;
    throw new PulseError("This operator needs a whole number.", line);
  }

  function compare(operator, left, right, line) {
    let a = left;
    let b = right;
    if (typeof a === "string" && typeof b === "string") {
      // text comparison
    } else if (typeof a === "number" && typeof b === "number") {
      // number comparison
    } else if (typeof a === "boolean" && typeof b === "boolean") {
      a = a ? 1 : 0;
      b = b ? 1 : 0;
    } else {
      throw new PulseError(
        `Runtime error: cannot compare ${typeName(left)} with ${typeName(right)}.`,
        line
      );
    }
    switch (operator) {
      case "<": return a < b;
      case "<=": return a <= b;
      case ">": return a > b;
      case ">=": return a >= b;
      default: throw new PulseError(`Unknown comparison '${operator}'.`, line);
    }
  }

  function containsValue(collection, value, line) {
    if (typeof collection === "string") {
      return collection.includes(toText(value));
    }
    if (Array.isArray(collection)) {
      return collection.some((item) => valuesEqual(item, value));
    }
    if (collection instanceof PulseTuple) {
      return collection.items.some((item) => valuesEqual(item, value));
    }
    if (collection instanceof PulseSet) {
      return collection.set.has(value);
    }
    if (collection instanceof PulseDict) {
      return collection.has(asDictKey(value));
    }
    throw new PulseError(
      `'contains' needs a collection or text, but found ${typeName(collection)}.`,
      line
    );
  }

  function slicePositions(length, start, stop, step) {
    const positions = [];
    if (step > 0) {
      let from = start === null ? 0 : start;
      let to = stop === null ? length : stop;
      if (from < 0) from += length;
      if (to < 0) to += length;
      from = Math.max(0, from);
      to = Math.min(length, to);
      for (let i = from; i < to; i += step) positions.push(i);
    } else {
      let from = start === null ? length - 1 : start;
      let to = stop === null ? -1 : stop;
      if (from < 0) from += length;
      if (to < 0 && stop !== null) to += length;
      from = Math.min(length - 1, from);
      for (let i = from; i > to && i >= 0; i += step) positions.push(i);
    }
    return positions;
  }

  function makeRandom(seed) {
    let state = seed >>> 0;
    return function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Method table                                                       */
  /* ------------------------------------------------------------------ */

  const BUILTIN_METHODS = {};

  function method(name, action) {
    BUILTIN_METHODS[name] = (receiver, args, line) => action(receiver, args, line);
  }

  function textReceiver(receiver, line) {
    if (typeof receiver === "string") return receiver;
    throw new PulseError("This method needs text.", line);
  }

  method("length", (receiver, args, line) => {
    if (typeof receiver === "string") return receiver.length;
    if (Array.isArray(receiver) || receiver instanceof PulseTuple ||
        receiver instanceof PulseDict || receiver instanceof PulseSet) {
      return lengthOf(receiver);
    }
    throw new PulseError(`A ${typeName(receiver)} has no length.`, line);
  });

  method("to_string", (receiver, args) => toText(receiver));

  method("convert", (receiver, args, line) => {
    const target = String(args[0] || "");
    return convertValue(receiver, target, line);
  });

  method("to_integer", (receiver, args, line) => convertValue(receiver, "integer", line));
  method("to_float", (receiver, args, line) => convertValue(receiver, "float", line));

  method("split", (receiver, args, line) => {
    const text = textReceiver(receiver, line);
    const separator = toText(args[0]);
    return text.split(separator);
  });

  method("replace", (receiver, args, line) => {
    const text = textReceiver(receiver, line);
    return text.split(toText(args[0])).join(toText(args[1]));
  });

  method("trim", (receiver, args, line) => textReceiver(receiver, line).trim());
  method("upper", (receiver, args, line) => textReceiver(receiver, line).toUpperCase());
  method("lower", (receiver, args, line) => textReceiver(receiver, line).toLowerCase());

  method("capitalize", (receiver, args, line) => {
    const text = textReceiver(receiver, line);
    if (text.length === 0) return text;
    return text[0].toUpperCase() + text.slice(1).toLowerCase();
  });

  method("reverse", (receiver, args, line) => {
    if (typeof receiver === "string") return [...receiver].reverse().join("");
    if (Array.isArray(receiver)) {
      receiver.reverse();
      return receiver;
    }
    throw new PulseError("reverse() needs text or a list.", line);
  });

  method("repeat", (receiver, args, line) => {
    const text = textReceiver(receiver, line);
    const count = Math.max(0, Math.trunc(Number(args[0]) || 0));
    return text.repeat(count);
  });

  method("join", (receiver, args, line) => {
    if (typeof receiver === "string") {
      const items = asList(args[0]);
      return items.map((item) => toText(item)).join(receiver);
    }
    if (Array.isArray(receiver) || receiver instanceof PulseTuple) {
      const items = asList(receiver);
      return items.map((item) => toText(item)).join(toText(args[0]));
    }
    throw new PulseError("join() needs a list or text.", line);
  });

  method("starts_with", (receiver, args, line) => textReceiver(receiver, line).startsWith(toText(args[0])));
  method("ends_with", (receiver, args, line) => textReceiver(receiver, line).endsWith(toText(args[0])));
  method("find", (receiver, args, line) => {
    if (typeof receiver === "string") return receiver.indexOf(toText(args[0]));
    const items = asList(receiver);
    for (let index = 0; index < items.length; index += 1) {
      if (valuesEqual(items[index], args[0])) return index;
    }
    return -1;
  });
  method("find_last", (receiver, args, line) => textReceiver(receiver, line).lastIndexOf(toText(args[0])));
  method("count", (receiver, args, line) => {
    if (typeof receiver === "string") {
      const needle = toText(args[0]);
      if (needle === "") return 0;
      let total = 0;
      let position = 0;
      for (;;) {
        const found = receiver.indexOf(needle, position);
        if (found === -1) break;
        total += 1;
        position = found + needle.length;
      }
      return total;
    }
    if (Array.isArray(receiver) || receiver instanceof PulseTuple) {
      return asList(receiver).filter((item) => valuesEqual(item, args[0])).length;
    }
    throw new PulseError("count() needs text or a list.", line);
  });

  method("words", (receiver, args, line) =>
    textReceiver(receiver, line).split(/\s+/).filter((part) => part.length > 0)
  );

  method("code", (receiver, args, line) => {
    const text = textReceiver(receiver, line);
    return text.length ? text.charCodeAt(0) : 0;
  });

  method("pad_left", (receiver, args, line) => {
    const text = textReceiver(receiver, line);
    const width = Math.trunc(Number(args[0]) || 0);
    const filler = toText(args[1] || " ");
    return text.padStart(width, filler[0] || " ");
  });

  method("pad_right", (receiver, args, line) => {
    const text = textReceiver(receiver, line);
    const width = Math.trunc(Number(args[0]) || 0);
    const filler = toText(args[1] || " ");
    return text.padEnd(width, filler[0] || " ");
  });

  method("is_digit", (receiver, args, line) => /^[0-9]+$/.test(textReceiver(receiver, line)));
  method("is_alpha", (receiver, args, line) => /^[A-Za-z]+$/.test(textReceiver(receiver, line)));
  method("is_alnum", (receiver, args, line) => /^[A-Za-z0-9]+$/.test(textReceiver(receiver, line)));
  method("is_space", (receiver, args, line) => /^\s*$/.test(textReceiver(receiver, line)));
  method("is_empty", (receiver, args, line) => {
    if (typeof receiver === "string") return receiver.length === 0;
    if (receiver instanceof PulseDict) return receiver.size === 0;
    if (receiver instanceof PulseSet) return receiver.set.size === 0;
    return asList(receiver).length === 0;
  });

  method("append", (receiver, args, line) => {
    if (!Array.isArray(receiver)) throw new PulseError("append() needs a list.", line);
    receiver.push(args[0]);
    return receiver;
  });

  method("extend", (receiver, args, line) => {
    if (!Array.isArray(receiver)) throw new PulseError("extend() needs a list.", line);
    receiver.push(...asList(args[0]));
    return receiver;
  });

  method("insert", (receiver, args, line) => {
    if (!Array.isArray(receiver)) throw new PulseError("insert() needs a list.", line);
    const position = Math.trunc(Number(args[0]) || 0);
    receiver.splice(position, 0, args[1]);
    return receiver;
  });

  method("remove", (receiver, args, line) => {
    if (Array.isArray(receiver)) {
      const index = receiver.findIndex((item) => valuesEqual(item, args[0]));
      if (index >= 0) receiver.splice(index, 1);
      return receiver;
    }
    if (receiver instanceof PulseSet) {
      receiver.set.delete(args[0]);
      return receiver;
    }
    if (receiver instanceof PulseDict) {
      receiver.map.delete(asDictKey(args[0]));
      return receiver;
    }
    throw new PulseError("remove() needs a list, set or dictionary.", line);
  });

  method("pop", (receiver, args, line) => {
    if (Array.isArray(receiver)) {
      const index = args.length ? Math.trunc(Number(args[0])) : receiver.length - 1;
      if (receiver.length === 0) throw new PulseError("Runtime error: pop from an empty list.", line);
      return receiver.splice(index, 1)[0];
    }
    if (receiver instanceof PulseDict) {
      const key = asDictKey(args[0]);
      if (!receiver.map.has(key)) {
        throw new PulseError(`Key '${toText(args[0])}' is not in this dictionary.`, line);
      }
      const value = receiver.map.get(key);
      receiver.map.delete(key);
      return value;
    }
    throw new PulseError("pop() needs a list or dictionary.", line);
  });

  method("clear", (receiver, args) => {
    if (Array.isArray(receiver)) receiver.length = 0;
    else if (receiver instanceof PulseDict) receiver.map.clear();
    else if (receiver instanceof PulseSet) receiver.set.clear();
    return receiver;
  });

  method("copy", (receiver, args) => {
    if (Array.isArray(receiver)) return receiver.slice();
    if (receiver instanceof PulseTuple) return new PulseTuple(receiver.items.slice());
    if (receiver instanceof PulseDict) {
      const copy = new PulseDict();
      for (const key of receiver.keys()) copy.set(key, receiver.get(key));
      return copy;
    }
    if (receiver instanceof PulseSet) {
      const copy = new PulseSet();
      for (const item of receiver.set) copy.set.add(item);
      return copy;
    }
    return receiver;
  });

  method("sort", (receiver, args, line) => {
    if (!Array.isArray(receiver)) throw new PulseError("sort() needs a list.", line);
    receiver.sort(compareValues);
    return receiver;
  });

  method("sorted", (receiver, args, line) => {
    const items = asList(receiver).slice();
    items.sort(compareValues);
    return items;
  });

  method("reversed", (receiver, args) => {
    const items = asList(receiver).slice();
    items.reverse();
    return items;
  });

  method("unique", (receiver, args, line) => {
    const items = asList(receiver);
    const unique = [];
    for (const item of items) {
      if (!unique.some((existing) => valuesEqual(existing, item))) unique.push(item);
    }
    return unique;
  });

  method("first", (receiver, args, line) => asList(receiver)[0]);
  method("last", (receiver, args, line) => {
    const items = asList(receiver);
    return items[items.length - 1];
  });
  method("sum", (receiver, args) => asList(receiver).reduce((total, item) => total + Number(item), 0));
  method("min", (receiver, args) => asList(receiver).slice().sort(compareValues)[0]);
  method("max", (receiver, args) => {
    const items = asList(receiver).slice().sort(compareValues);
    return items[items.length - 1];
  });

  method("keys", (receiver, args, line) => {
    if (!(receiver instanceof PulseDict)) throw new PulseError("keys() needs a dictionary.", line);
    return receiver.keys();
  });
  method("values", (receiver, args, line) => {
    if (!(receiver instanceof PulseDict)) throw new PulseError("values() needs a dictionary.", line);
    return receiver.values();
  });
  method("items", (receiver, args, line) => {
    if (!(receiver instanceof PulseDict)) throw new PulseError("items() needs a dictionary.", line);
    return receiver.keys().map((key) => new PulseTuple([key, receiver.get(key)]));
  });
  method("to_list", (receiver, args, line) => {
    if (receiver instanceof PulseDict) {
      return receiver.keys().map((key) => new PulseTuple([key, receiver.get(key)]));
    }
    if (receiver instanceof PulseSet) return [...receiver.set];
    return asList(receiver).slice();
  });
  method("get", (receiver, args, line) => {
    if (!(receiver instanceof PulseDict)) throw new PulseError("get() needs a dictionary.", line);
    const key = asDictKey(args[0]);
    if (receiver.map.has(key)) return receiver.map.get(key);
    if (args.length > 1) return args[1];
    throw new PulseError(`Key '${toText(args[0])}' is not in this dictionary.`, line);
  });
  method("has", (receiver, args, line) => {
    if (receiver instanceof PulseDict) return receiver.has(asDictKey(args[0]));
    if (receiver instanceof PulseSet) return receiver.set.has(args[0]);
    throw new PulseError("has() needs a dictionary or set.", line);
  });
  method("update", (receiver, args, line) => {
    if (!(receiver instanceof PulseDict)) throw new PulseError("update() needs a dictionary.", line);
    const other = args[0];
    if (!(other instanceof PulseDict)) throw new PulseError("update() needs a dictionary.", line);
    for (const key of other.keys()) receiver.set(key, other.get(key));
    return receiver;
  });

  method("add", (receiver, args, line) => {
    if (receiver instanceof PulseSet) {
      receiver.set.add(args[0]);
      return receiver;
    }
    if (Array.isArray(receiver)) {
      receiver.push(args[0]);
      return receiver;
    }
    throw new PulseError("add() needs a set.", line);
  });

  method("merge", (receiver, args, line) => {
    if (!(receiver instanceof PulseSet)) throw new PulseError("merge() needs a set.", line);
    const result = new PulseSet();
    for (const item of receiver.set) result.set.add(item);
    for (const item of setOf(args[0], line)) result.set.add(item);
    return result;
  });
  method("intersection", (receiver, args, line) => {
    if (!(receiver instanceof PulseSet)) throw new PulseError("intersection() needs a set.", line);
    const other = setOf(args[0], line);
    const result = new PulseSet();
    for (const item of receiver.set) if (other.has(item)) result.set.add(item);
    return result;
  });
  method("difference", (receiver, args, line) => {
    if (!(receiver instanceof PulseSet)) throw new PulseError("difference() needs a set.", line);
    const other = setOf(args[0], line);
    const result = new PulseSet();
    for (const item of receiver.set) if (!other.has(item)) result.set.add(item);
    return result;
  });
  method("is_subset", (receiver, args, line) => {
    if (!(receiver instanceof PulseSet)) throw new PulseError("is_subset() needs a set.", line);
    const other = setOf(args[0], line);
    for (const item of receiver.set) if (!other.has(item)) return false;
    return true;
  });

  method("map", (receiver, args, line) => {
    if (!(receiver instanceof PulseIterator)) throw new PulseError("map() needs an iterator.", line);
    const callable = args[0];
    const items = receiver.items.slice(receiver.index).map((item) => {
      if (!(callable instanceof PulseFunction)) {
        throw new PulseError("map() needs a function.", line);
      }
      return callPulseFunction(callable, [item]);
    });
    return new PulseIterator(items);
  });

  method("filter", (receiver, args, line) => {
    if (!(receiver instanceof PulseIterator)) throw new PulseError("filter() needs an iterator.", line);
    const callable = args[0];
    const items = receiver.items.slice(receiver.index).filter((item) => {
      if (!(callable instanceof PulseFunction)) {
        throw new PulseError("filter() needs a function.", line);
      }
      return truthy(callPulseFunction(callable, [item]));
    });
    return new PulseIterator(items);
  });

  function setOf(value, line) {
    if (value instanceof PulseSet) return value.set;
    throw new PulseError("This tool needs a set.", line);
  }

  function compareValues(left, right) {
    if (typeof left === "number" && typeof right === "number") return left - right;
    return String(toText(left)).localeCompare(String(toText(right)));
  }

  function convertValue(value, target, line) {
    switch (target) {
      case "string":
        return toText(value);
      case "integer":
        if (typeof value === "number") return Math.trunc(value);
        if (typeof value === "string") {
          const number = Number(value.trim());
          if (!Number.isFinite(number)) throw new PulseError(`'${value}' is not a number.`, line);
          return Math.trunc(number);
        }
        if (typeof value === "boolean") return value ? 1 : 0;
        break;
      case "float":
        if (typeof value === "number") return value;
        if (typeof value === "string") {
          const number = Number(value.trim());
          if (!Number.isFinite(number)) throw new PulseError(`'${value}' is not a number.`, line);
          return number;
        }
        break;
      case "bool":
        if (typeof value === "boolean") return value;
        if (typeof value === "number") return value !== 0;
        if (typeof value === "string") return value === "true";
        break;
      case "list":
        return asList(value).slice();
      case "tuple":
        return new PulseTuple(asList(value).slice());
      case "dict":
        if (value instanceof PulseDict) return value;
        break;
      default:
        if (/^int(1|2|4|8|16|32|64)$/.test(target)) {
          const number = Math.trunc(Number(value));
          if (!Number.isFinite(number)) throw new PulseError(`Cannot convert to ${target}.`, line);
          return number;
        }
        throw new PulseError(`Unknown type '${target}' for convert().`, line);
    }
    throw new PulseError(`Cannot convert ${typeName(value)} to ${target}.`, line);
  }

  /* -------------------- namespace implementations --------------------- */

  function numberArg(value, line) {
    if (typeof value === "number") return value;
    throw new PulseError("This tool needs a number.", line);
  }

  function mathCall(name, args, line) {
    const one = () => numberArg(args[0], line);
    switch (name) {
      case "sqrt": return Math.sqrt(one());
      case "floor": return Math.floor(one());
      case "ceil": return Math.ceil(one());
      case "abs": return Math.abs(one());
      case "sin": return Math.sin(one());
      case "cos": return Math.cos(one());
      case "tan": return Math.tan(one());
      case "asin": return Math.asin(one());
      case "acos": return Math.acos(one());
      case "atan": return Math.atan(one());
      case "log": return Math.log(one());
      case "log2": return Math.log2(one());
      case "log10": return Math.log10(one());
      case "exp": return Math.exp(one());
      case "round": {
        const value = one();
        return Math.sign(value) * Math.floor(Math.abs(value) + 0.5);
      }
      case "trunc": return Math.trunc(one());
      case "sign": return Math.sign(one());
      case "pow": return Math.pow(numberArg(args[0], line), numberArg(args[1], line));
      case "min": return Math.min(numberArg(args[0], line), numberArg(args[1], line));
      case "max": return Math.max(numberArg(args[0], line), numberArg(args[1], line));
      case "atan2": return Math.atan2(numberArg(args[0], line), numberArg(args[1], line));
      case "hypot": return Math.hypot(numberArg(args[0], line), numberArg(args[1], line));
      case "clamp": {
        const [value, low, high] = args.map((item) => numberArg(item, line));
        return Math.min(Math.max(value, low), high);
      }
      case "pi": return Math.PI;
      case "e": return Math.E;
      default:
        throw new PulseError(`Invalid math function or argument count: 'math.${name}'.`, line);
    }
  }

  function textCall(name, args, line) {
    const text = () => toText(args[0]);
    switch (name) {
      case "code": {
        const value = text();
        return value.length ? value.charCodeAt(0) : 0;
      }
      case "character": return String.fromCharCode(numberArg(args[0], line));
      case "hex": {
        const value = text();
        return [...value].map((ch) => ch.charCodeAt(0).toString(16).padStart(2, "0")).join("").toUpperCase();
      }
      case "from_hex": {
        const value = text();
        let result = "";
        for (let index = 0; index + 1 < value.length; index += 2) {
          result += String.fromCharCode(parseInt(value.slice(index, index + 2), 16));
        }
        return result;
      }
      case "base64_encode": {
        const bytes = new TextEncoder().encode(text());
        let binary = "";
        bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
        return btoa(binary);
      }
      case "base64_decode": {
        const binary = atob(text());
        const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
        return new TextDecoder().decode(bytes);
      }
      case "url_encode": return encodeURIComponent(text()).replace(/%20/g, "+");
      case "url_decode": return decodeURIComponent(text().replace(/\+/g, " "));
      default:
        throw new PulseError(`Unknown tool 'text.${name}'.`, line);
    }
  }

  function toPlain(value) {
    if (value === null || value === undefined) return null;
    if (value instanceof PulseTuple) return value.items.map(toPlain);
    if (Array.isArray(value)) return value.map(toPlain);
    if (value instanceof PulseDict) {
      const object = {};
      for (const key of value.keys()) object[String(key)] = toPlain(value.get(key));
      return object;
    }
    if (value instanceof PulseSet) return [...value.set].map(toPlain);
    if (value instanceof PulseObject) {
      const object = {};
      for (const [key, info] of value.fields) {
        object[key] = toPlain(info && Object.prototype.hasOwnProperty.call(info, "value") ? info.value : info);
      }
      return object;
    }
    return value;
  }

  function fromPlain(value) {
    if (value === null) return null;
    if (Array.isArray(value)) return value.map(fromPlain);
    if (typeof value === "object") {
      const dict = new PulseDict();
      for (const key of Object.keys(value)) dict.set(key, fromPlain(value[key]));
      return dict;
    }
    return value;
  }

  function jsonCall(name, args, line) {
    if (name === "encode") return JSON.stringify(toPlain(args[0]));
    if (name === "decode") {
      const text = toText(args[0]);
      try {
        return fromPlain(JSON.parse(text));
      } catch (error) {
        throw new PulseError(`json.decode: unexpected character.`, line);
      }
    }
    throw new PulseError(`Unknown tool 'json.${name}'.`, line);
  }

  function busyWait(milliseconds) {
    if (milliseconds <= 0) return;
    const end = Date.now() + milliseconds;
    while (Date.now() < end) {
      // Busy wait, like the compiled Pulse runtime, to keep the preview
      // synchronous so the next statement runs after the pause.
    }
  }

  function fileCall(files, name, values, line) {
    const need = (count) => {
      if (values.length !== count) {
        throw new PulseError(`file.${name} takes ${count} value(s).`, line);
      }
    };
    switch (name) {
      case "exists":
        need(1);
        return files.exists(values[0], line);
      case "size":
        need(1);
        return files.size(values[0], line);
      case "info": {
        need(1);
        const info = files.info(values[0], line);
        const result = new PulseDict();
        result.set("exists", info.exists);
        result.set("size", info.size);
        result.set("is_file", info.is_file);
        result.set("is_directory", info.is_directory);
        result.set("modified", info.modified);
        return result;
      }
      case "load":
        need(1);
        return files.load(values[0], line);
      case "save":
        need(2);
        return files.save(values[0], toText(values[1]), line);
      case "add":
        need(2);
        return files.add(values[0], toText(values[1]), line);
      case "remove":
        need(1);
        return files.remove(values[0], line);
      default:
        throw new PulseError(`Unknown tool 'file.${name}'.`, line);
    }
  }

  function directoryCall(files, name, values, line) {
    const need = (count) => {
      if (values.length !== count) {
        throw new PulseError(`directory.${name} takes ${count} value(s).`, line);
      }
    };
    switch (name) {
      case "create":
        need(1);
        return files.createDir(values[0], line);
      case "list":
        need(1);
        return files.listDir(values[0], line);
      case "remove":
        need(1);
        return files.removeDir(values[0], line);
      default:
        throw new PulseError(`Unknown tool 'directory.${name}'.`, line);
    }
  }

  function initCall(name, values, line) {
    if (name === "gc") {
      if (values.length !== 1 || typeof values[0] !== "boolean") {
        throw new PulseError("Runtime error: init.gc expects true or false.", line);
      }
      return null;
    }
    if (name === "alignment") {
      if (values.length !== 1 || typeof values[0] !== "number" || !Number.isInteger(values[0]) ||
          values[0] < 8 || (values[0] & (values[0] - 1)) !== 0) {
        throw new PulseError("Runtime error: init.alignment expects a power of two at least sizeof(void*).", line);
      }
      return null;
    }
    if (name === "alloc") {
      if (values.length !== 1 || typeof values[0] !== "number" || !Number.isFinite(values[0]) || values[0] < 0) {
        throw new PulseError("Runtime error: init.alloc expects a valid positive byte count.", line);
      }
      return null;
    }
    throw new PulseError(`Unknown tool 'init.${name}'.`, line);
  }

  function netCall(interpreter, name, values, line) {
    const need = (count) => {
      if (values.length !== count) {
        throw new PulseError(`net.${name} takes ${count} value(s).`, line);
      }
    };
    if (name === "get") {
      need(1);
      const url = toText(values[0]);
      if (!/^https?:\/\//i.test(url)) {
        throw new PulseError(
          "Runtime error: net.get supports http:// and https:// addresses only.",
          line
        );
      }
      if (interpreter.netGet) return interpreter.netGet(url, line);
      if (typeof XMLHttpRequest === "undefined") {
        throw new PulseError(
          "Runtime error: net.get is not available here. Run net.get in the browser, or pass a netGet function in Node.",
          line
        );
      }
      try {
        const request = new XMLHttpRequest();
        request.open("GET", url, false);
        request.send(null);
        if (request.status === 0) {
          throw new Error("blocked or unreachable");
        }
        return request.responseText;
      } catch (error) {
        throw new PulseError(
          `Runtime error: net.get could not fetch '${url}'. In a browser the server must allow cross-origin requests (CORS), and the address must use http or https.`,
          line
        );
      }
    }
    if (name === "connect") {
      need(2);
      const host = toText(values[0]);
      const port = values[1];
      if (!host) throw new PulseError("Runtime error: net.connect needs a host name.", line);
      if (typeof port !== "number" || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new PulseError("Runtime error: net.connect needs a port between 1 and 65535.", line);
      }
      const handle = interpreter.nextNetHandle++;
      interpreter.netHandles.set(handle, { host, port, closed: false });
      return handle;
    }
    if (name === "send") {
      need(2);
      const socket = interpreter.netHandles.get(values[0]);
      if (!socket || socket.closed) {
        throw new PulseError("Runtime error: net.send connection is not open.", line);
      }
      const text = toText(values[1]);
      const encoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
      const bytes = encoder ? encoder.encode(text).length : (typeof Buffer !== "undefined" ? Buffer.byteLength(text, "utf8") : text.length);
      return bytes;
    }
    if (name === "receive") {
      need(2);
      const socket = interpreter.netHandles.get(values[0]);
      if (!socket) {
        throw new PulseError("Runtime error: net.receive connection is not open.", line);
      }
      const limit = values[1];
      if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > 1000000) {
        throw new PulseError("Runtime error: net.receive needs a limit between 1 and 1000000 bytes.", line);
      }
      if (socket.closed) throw new PulseError("Runtime error: net.receive connection is not open.", line);
      return "";
    }
    if (name === "close") {
      need(1);
      const socket = interpreter.netHandles.get(values[0]);
      if (socket) socket.closed = true;
      return null;
    }
    throw new PulseError(`Unknown tool 'net.${name}'.`, line);
  }

  /* ------------------------- inline C preview ------------------------ */

  // A browser cannot build C. These helpers read a useful part of inline C
  // (declarations, loops, casts, pointers from malloc, bit operations and the
  // Pulse runtime_value API) and run it as JavaScript with BigInt integers.

  const C_TYPE_WORDS = new Set([
    "void", "bool", "_Bool", "char", "short", "int", "long", "float", "double",
    "signed", "unsigned", "size_t", "ssize_t", "ptrdiff_t", "intptr_t", "uintptr_t",
    "int8_t", "int16_t", "int32_t", "int64_t",
    "uint8_t", "uint16_t", "uint32_t", "uint64_t",
  ]);
  const C_QUALIFIERS = new Set([
    "const", "volatile", "static", "register", "extern", "inline", "restrict",
  ]);
  const C_ASSIGN_OPS = new Set([
    "=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=",
  ]);
  const C_MULTI_OPS = [
    "<<=", ">>=", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=",
    "&&", "||", "<<", ">>", "<=", ">=", "==", "!=", "->",
  ];
  const C_MATH_FUNCTIONS = new Set([
    "ceil", "floor", "round", "sqrt", "fabs", "pow", "sin", "cos", "tan", "log", "exp",
    "fmin", "fmax",
  ]);
  const INLINE_C_CACHE = new Map();

  function lexInlineC(source) {
    const tokens = [];
    const text = String(source);
    let i = 0;
    const n = text.length;
    const readEscape = (at) => {
      let j = at;
      const ch = text[j++];
      const simple = {
        n: "\n", t: "\t", r: "\r", "0": "\0", "\\": "\\",
        '"': '"', "'": "'", a: "\x07", b: "\b", f: "\f", v: "\v",
      };
      if (Object.prototype.hasOwnProperty.call(simple, ch)) return { value: simple[ch], next: j };
      if (ch === "x") {
        const match = /^[0-9a-fA-F]{1,2}/.exec(text.slice(j));
        if (match) {
          return { value: String.fromCharCode(parseInt(match[0], 16)), next: j + match[0].length };
        }
      }
      return { value: ch, next: j };
    };
    while (i < n) {
      const ch = text[i];
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      if (ch === "/" && text[i + 1] === "/") {
        while (i < n && text[i] !== "\n") i += 1;
        continue;
      }
      if (ch === "/" && text[i + 1] === "*") {
        i += 2;
        while (i < n && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
        i += 2;
        continue;
      }
      if (ch === '"') {
        let j = i + 1;
        let value = "";
        while (j < n && text[j] !== '"') {
          if (text[j] === "\\") {
            const escaped = readEscape(j + 1);
            value += escaped.value;
            j = escaped.next;
          } else {
            value += text[j];
            j += 1;
          }
        }
        if (j >= n) throw new Error("unclosed string");
        tokens.push({ type: "string", value });
        i = j + 1;
        continue;
      }
      if (ch === "'") {
        let j = i + 1;
        let code = 0;
        if (text[j] === "\\") {
          const escaped = readEscape(j + 1);
          code = escaped.value.charCodeAt(0);
          j = escaped.next;
        } else {
          code = text.charCodeAt(j);
          j += 1;
        }
        if (text[j] !== "'") throw new Error("unclosed character literal");
        tokens.push({ type: "number", value: BigInt(code) });
        i = j + 1;
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(text[i + 1] || ""))) {
        const start = i;
        if (text[i] === "0" && (text[i + 1] === "x" || text[i + 1] === "X")) {
          i += 2;
          while (/[0-9a-fA-F]/.test(text[i] || "")) i += 1;
          const digits = text.slice(start + 2, i) || "0";
          while (/[uUlL]/.test(text[i] || "")) i += 1;
          tokens.push({ type: "number", value: BigInt("0x" + digits) });
          continue;
        }
        let isFloat = false;
        while (/[0-9]/.test(text[i] || "")) i += 1;
        if (text[i] === ".") {
          isFloat = true;
          i += 1;
          while (/[0-9]/.test(text[i] || "")) i += 1;
        }
        if (text[i] === "e" || text[i] === "E") {
          const save = i;
          i += 1;
          if (text[i] === "+" || text[i] === "-") i += 1;
          if (/[0-9]/.test(text[i] || "")) {
            isFloat = true;
            while (/[0-9]/.test(text[i] || "")) i += 1;
          } else {
            i = save;
          }
        }
        const raw = text.slice(start, i);
        const suffixStart = i;
        while (/[uUlLfF]/.test(text[i] || "")) i += 1;
        const suffix = text.slice(suffixStart, i);
        if (isFloat || /[fF]/.test(suffix)) tokens.push({ type: "number", value: Number(raw) });
        else tokens.push({ type: "number", value: BigInt(raw) });
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_]/.test(text[j])) j += 1;
        tokens.push({ type: "id", value: text.slice(i, j) });
        i = j;
        continue;
      }
      let matched = null;
      for (const op of C_MULTI_OPS) {
        if (text.startsWith(op, i)) {
          matched = op;
          break;
        }
      }
      if (matched) {
        tokens.push({ type: "op", value: matched });
        i += matched.length;
        continue;
      }
      if ("+-*/%&|^~!<>=?:;,.(){}[]".includes(ch)) {
        tokens.push({ type: "op", value: ch });
        i += 1;
        continue;
      }
      throw new Error(`unexpected character '${ch}'`);
    }
    tokens.push({ type: "eof", value: "" });
    return tokens;
  }

  class InlineCParser {
    constructor(tokens) {
      this.tokens = tokens;
      this.pos = 0;
    }
    peek(offset = 0) {
      return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
    }
    next() {
      return this.tokens[this.pos++];
    }
    check(value) {
      const token = this.peek();
      return (token.type === "op" || token.type === "id") && token.value === value;
    }
    accept(value) {
      if (this.check(value)) {
        this.pos += 1;
        return true;
      }
      return false;
    }
    expect(value) {
      if (!this.check(value)) {
        throw new Error(`expected '${value}' near '${this.peek().value}'`);
      }
      return this.next();
    }
    isTypeStart() {
      const token = this.peek();
      return token.type === "id" && (C_TYPE_WORDS.has(token.value) || C_QUALIFIERS.has(token.value));
    }
    parseTypeSpec() {
      const words = [];
      while (this.peek().type === "id" &&
             (C_TYPE_WORDS.has(this.peek().value) || C_QUALIFIERS.has(this.peek().value))) {
        words.push(this.next().value);
      }
      if (words.length === 0) throw new Error("expected a C type");
      let base = "int";
      for (const word of words) {
        if (C_TYPE_WORDS.has(word) && !C_QUALIFIERS.has(word) && word !== "signed" && word !== "unsigned") {
          base = word;
        }
      }
      if (words.some((word) => word === "unsigned" || word === "signed")) {
        if (base === "int" && words.includes("long")) base = words.includes("unsigned") ? "uint64_t" : "int64_t";
      }
      let stars = 0;
      while (this.accept("*")) stars += 1;
      return { typeName: base, stars };
    }
    parseProgram() {
      const body = [];
      while (this.peek().type !== "eof") body.push(this.statement());
      return { type: "block", body };
    }
    block() {
      this.expect("{");
      const body = [];
      while (!this.check("}")) {
        if (this.peek().type === "eof") throw new Error("missing closing '}'");
        body.push(this.statement());
      }
      this.expect("}");
      return { type: "block", body };
    }
    statement() {
      const token = this.peek();
      if (this.check("{")) return this.block();
      if (token.type === "id") {
        if (token.value === "if") return this.ifStatement();
        if (token.value === "for") return this.forStatement();
        if (token.value === "while") return this.whileStatement();
        if (token.value === "break") {
          this.next();
          this.expect(";");
          return { type: "break" };
        }
        if (token.value === "continue") {
          this.next();
          this.expect(";");
          return { type: "continue" };
        }
        if (token.value === "return") {
          this.next();
          let value = null;
          if (!this.check(";")) value = this.expression();
          this.expect(";");
          return { type: "return", value };
        }
        if (this.isTypeStart()) return this.declaration(true);
      }
      if (this.accept(";")) return { type: "empty" };
      const expr = this.expression();
      this.expect(";");
      return { type: "expr", expr };
    }
    declaration(needSemicolon) {
      const spec = this.parseTypeSpec();
      const items = [];
      let first = true;
      do {
        let extraStars = 0;
        if (!first) while (this.accept("*")) extraStars += 1;
        const nameToken = this.next();
        if (nameToken.type !== "id") throw new Error("expected a variable name in a C declaration");
        let init = null;
        if (this.accept("=")) init = this.expression();
        items.push({
          name: nameToken.value,
          stars: first ? spec.stars + extraStars : extraStars,
          init,
        });
        first = false;
      } while (this.accept(","));
      if (needSemicolon) this.expect(";");
      return { type: "decl", typeName: spec.typeName, items };
    }
    ifStatement() {
      this.next();
      this.expect("(");
      const test = this.expression();
      this.expect(")");
      const thenBranch = this.statement();
      let elseBranch = null;
      if (this.peek().type === "id" && this.peek().value === "else") {
        this.next();
        elseBranch = this.statement();
      }
      return { type: "if", test, thenBranch, elseBranch };
    }
    forStatement() {
      this.next();
      this.expect("(");
      let init = null;
      if (!this.check(";")) {
        if (this.isTypeStart()) init = this.declaration(false);
        else init = { type: "expr", expr: this.expression() };
      }
      this.expect(";");
      let test = null;
      if (!this.check(";")) test = this.expression();
      this.expect(";");
      let update = null;
      if (!this.check(")")) update = this.expression();
      this.expect(")");
      const body = this.statement();
      return { type: "for", init, test, update, body };
    }
    whileStatement() {
      this.next();
      this.expect("(");
      const test = this.expression();
      this.expect(")");
      const body = this.statement();
      return { type: "while", test, body };
    }
    expression() {
      return this.assignment();
    }
    assignment() {
      const left = this.ternary();
      const token = this.peek();
      if (token.type === "op" && C_ASSIGN_OPS.has(token.value)) {
        this.next();
        const right = this.assignment();
        return { type: "assign", op: token.value, target: left, value: right };
      }
      return left;
    }
    ternary() {
      const test = this.binary(["||"], () => this.logicalAnd());
      if (this.accept("?")) {
        const yes = this.expression();
        this.expect(":");
        const no = this.ternary();
        return { type: "cond", test, yes, no };
      }
      return test;
    }
    logicalAnd() {
      return this.binary(["&&"], () => this.bitwiseOr());
    }
    bitwiseOr() {
      return this.binary(["|"], () => this.bitwiseXor());
    }
    bitwiseXor() {
      return this.binary(["^"], () => this.bitwiseAnd());
    }
    bitwiseAnd() {
      return this.binary(["&"], () => this.equality());
    }
    equality() {
      return this.binary(["==", "!="], () => this.relational());
    }
    relational() {
      return this.binary(["<", "<=", ">", ">="], () => this.shift());
    }
    shift() {
      return this.binary(["<<", ">>"], () => this.additive());
    }
    additive() {
      return this.binary(["+", "-"], () => this.multiplicative());
    }
    multiplicative() {
      return this.binary(["*", "/", "%"], () => this.unary());
    }
    binary(ops, next) {
      let left = next();
      while (this.peek().type === "op" && ops.includes(this.peek().value)) {
        const op = this.next().value;
        const right = next();
        left = { type: "bin", op, left, right };
      }
      return left;
    }
    unary() {
      const token = this.peek();
      if (token.type === "op" && ["-", "+", "!", "~", "++", "--", "*", "&"].includes(token.value)) {
        this.next();
        return { type: "un", op: token.value, expr: this.unary() };
      }
      if (token.type === "id" && token.value === "sizeof") {
        this.next();
        if (this.check("(")) {
          const save = this.pos;
          this.next();
          if (this.isTypeStart()) {
            const spec = this.parseTypeSpec();
            this.expect(")");
            return { type: "sizeof", typeName: spec.typeName, stars: spec.stars };
          }
          this.pos = save;
        }
        return { type: "sizeofExpr", expr: this.unary() };
      }
      if (this.check("(")) {
        const save = this.pos;
        this.next();
        if (this.isTypeStart()) {
          try {
            const spec = this.parseTypeSpec();
            if (this.accept(")")) {
              const expr = this.unary();
              return { type: "cast", typeName: spec.typeName, stars: spec.stars, expr };
            }
          } catch (error) {
            // Not a cast; parse it again as a parenthesized expression.
          }
        }
        this.pos = save;
      }
      return this.postfix();
    }
    postfix() {
      let node = this.primary();
      for (;;) {
        if (this.accept("[")) {
          const index = this.expression();
          this.expect("]");
          node = { type: "index", base: node, index };
          continue;
        }
        if (this.peek().type === "op" && (this.peek().value === "++" || this.peek().value === "--")) {
          const op = this.next().value;
          node = { type: "post", op, expr: node };
          continue;
        }
        if (this.check(".") || this.check("->")) {
          this.next();
          const name = this.next();
          if (name.type !== "id") throw new Error("expected a member name");
          node = { type: "member", object: node, name: name.value };
          continue;
        }
        break;
      }
      return node;
    }
    primary() {
      const token = this.next();
      if (token.type === "number") return { type: "num", value: token.value };
      if (token.type === "string") return { type: "str", value: token.value };
      if (token.type === "id") {
        if (token.value === "true" || token.value === "false") {
          return { type: "num", value: token.value === "true" ? 1n : 0n };
        }
        if (this.accept("(")) {
          const args = [];
          if (!this.check(")")) {
            do {
              args.push(this.expression());
            } while (this.accept(","));
          }
          this.expect(")");
          return { type: "call", name: token.value, args };
        }
        return { type: "id", name: token.value };
      }
      if (token.type === "op" && token.value === "(") {
        const expr = this.expression();
        this.expect(")");
        return expr;
      }
      const near = this.tokens.slice(Math.max(0, this.pos - 4), this.pos + 2).map((item) => item.value).join(" ");
      throw new Error(`unexpected token '${token.value}' near '${near}'`);
    }
  }

  function inlineCDefaultValue(typeName, stars) {
    if (stars > 0) return "null";
    if (typeName === "double" || typeName === "float") return "0";
    return "0n";
  }

  function inlineCSizeof(typeName, stars) {
    if (stars > 0) return 8n;
    if (["char", "uint8_t", "int8_t", "bool", "_Bool"].includes(typeName)) return 1n;
    if (["int", "float", "uint32_t", "int32_t"].includes(typeName)) return 4n;
    return 8n;
  }

  function compileInlineC(source) {
    const text = String(source);
    if (INLINE_C_CACHE.has(text)) return INLINE_C_CACHE.get(text);
    const tokens = lexInlineC(text);
    const program = new InlineCParser(tokens).parseProgram();
    const genExpression = (node) => {
      switch (node.type) {
        case "num":
          return typeof node.value === "bigint" ? `${node.value}n` : String(node.value);
        case "str":
          return JSON.stringify(node.value);
        case "id": {
          if (node.name === "NULL") return "null";
          if (node.name === "stderr") return '"stderr"';
          if (node.name === "stdout") return '"stdout"';
          if (node.name === "stdin") return '"stdin"';
          if (node.name.startsWith("var_")) {
            return `__rt.cellGet(${JSON.stringify(node.name.slice(4))})`;
          }
          return node.name;
        }
        case "call": {
          const name = node.name;
          const args = node.args.map(genExpression);
          if (name === "cell_get") {
            const arg = node.args[0];
            if (!arg || arg.type !== "id" || !arg.name.startsWith("var_")) {
              throw new Error("cell_get needs a Pulse variable name such as var_count");
            }
            return `__rt.cellGet(${JSON.stringify(arg.name.slice(4))})`;
          }
          if (name === "cell_set") {
            const arg = node.args[0];
            if (!arg || arg.type !== "id" || !arg.name.startsWith("var_")) {
              throw new Error("cell_set needs a Pulse variable name such as var_count");
            }
            return `__rt.cellSet(${JSON.stringify(arg.name.slice(4))}, ${args[1] || "null"})`;
          }
          if (name === "UINT64_C" || name === "INT64_C") return `__rt.int(${args[0] || "0n"})`;
          if (name === "__builtin_popcountll" || name === "__builtin_popcount") return `__rt.popcount(${args[0] || "0n"})`;
          if (name === "malloc") return `__rt.malloc(${args[0] || "0n"})`;
          if (name === "calloc") return `__rt.calloc(${args[0] || "0n"}, ${args[1] || "0n"})`;
          if (name === "free") return `__rt.free(${args[0] || "null"})`;
          if (name === "value_random_next") return "__rt.valueRandomNext()";
          if (name === "value_to_i64") return `__rt.valueToI64(${args[0] || "null"}, ${args[1] || '""'})`;
          if (name === "value_as_number") return `__rt.valueAsNumber(${args[0] || "null"}, ${args[1] || '""'})`;
          if (name === "value_integer_from_i64") return `__rt.valueIntegerFromI64(${args[0] || "0n"})`;
          if (name === "value_float") return `__rt.valueFloat(${args[0] || "0"})`;
          if (name === "puts") return `__rt.puts(${args.join(", ")})`;
          if (name === "printf") return `__rt.printf(${args.join(", ")})`;
          if (name === "fprintf") return `__rt.fprintf(${args.join(", ")})`;
          if (name === "exit") return `__rt.exit(${args[0] || "1n"})`;
          if (name === "fflush") return "0n";
          if (name === "abs") return `__rt.abs(${args[0] || "0n"})`;
          if (C_MATH_FUNCTIONS.has(name)) return `__rt.${name}(${args.join(", ")})`;
          return `__rt.call(${JSON.stringify(name)}, [${args.join(", ")}])`;
        }
        case "index":
          return `(${genExpression(node.base)}[${genExpression(node.index)}])`;
        case "member":
          return `__rt.member(${genExpression(node.object)}, ${JSON.stringify(node.name)})`;
        case "un": {
          if (node.op === "+") return `(${genExpression(node.expr)})`;
          if (node.op === "&") return `__rt.address(${genExpression(node.expr)})`;
          if (node.op === "*") return `__rt.deref(${genExpression(node.expr)})`;
          return `(${node.op}(${genExpression(node.expr)}))`;
        }
        case "post":
          return `((${genExpression(node.expr)})${node.op})`;
        case "bin":
          return `(${genExpression(node.left)} ${node.op} ${genExpression(node.right)})`;
        case "assign":
          return `(${genExpression(node.target)} ${node.op} ${genExpression(node.value)})`;
        case "cond":
          return `((${genExpression(node.test)}) ? (${genExpression(node.yes)}) : (${genExpression(node.no)}))`;
        case "cast": {
          const inner = genExpression(node.expr);
          if (node.stars > 0) return `__rt.toPtr(${inner})`;
          if (node.typeName === "uintptr_t") return `__rt.uintptr(${inner})`;
          if (node.typeName === "double" || node.typeName === "float") return `__rt.num(${inner})`;
          return `__rt.int(${inner})`;
        }
        case "sizeof":
          return `${inlineCSizeof(node.typeName, node.stars)}n`;
        case "sizeofExpr":
          return "8n";
        default:
          throw new Error(`unsupported C expression '${node.type}'`);
      }
    };
    const genDeclaration = (statement) => {
      const parts = statement.items.map((item) => {
        const initial = item.init ? genExpression(item.init) : inlineCDefaultValue(statement.typeName, item.stars);
        return `${item.name} = ${initial}`;
      });
      return `let ${parts.join(", ")}`;
    };
    const genBody = (statement) => `{ ${genStatement(statement)} }`;
    const genStatement = (statement) => {
      switch (statement.type) {
        case "block":
          return `{ ${statement.body.map(genStatement).join("\n")} }`;
        case "decl":
          return `${genDeclaration(statement)};`;
        case "expr":
          return `${genExpression(statement.expr)};`;
        case "empty":
          return ";";
        case "break":
          return "break;";
        case "continue":
          return "continue;";
        case "return":
          throw new Error("return inside inline_c is not supported in the browser preview");
        case "if":
          return `if (${genExpression(statement.test)}) ${genBody(statement.thenBranch)}` +
            (statement.elseBranch ? ` else ${genBody(statement.elseBranch)}` : "");
        case "for": {
          let init = "";
          if (statement.init) {
            init = statement.init.type === "decl" ? genDeclaration(statement.init) : genExpression(statement.init.expr);
          }
          const test = statement.test ? genExpression(statement.test) : "";
          const update = statement.update ? genExpression(statement.update) : "";
          return `for (${init}; ${test}; ${update}) ${genBody(statement.body)}`;
        }
        case "while":
          return `while (${genExpression(statement.test)}) ${genBody(statement.body)}`;
        default:
          throw new Error(`unsupported C statement '${statement.type}'`);
      }
    };
    const code = genStatement(program);
    let compiled;
    try {
      compiled = new Function("__rt", code);
    } catch (error) {
      throw new Error(`generated JavaScript is invalid: ${error.message}`);
    }
    INLINE_C_CACHE.set(text, compiled);
    return compiled;
  }

  function makeInlineRuntime(interpreter, env, line) {
    const rt = {
      int(value) {
        if (typeof value === "bigint") return value;
        if (typeof value === "number") return BigInt(Math.trunc(value));
        if (typeof value === "boolean") return value ? 1n : 0n;
        throw new PulseError("Runtime error: inline_c expected an integer value.", line);
      },
      num(value) {
        if (typeof value === "number") return value;
        if (typeof value === "bigint") return Number(value);
        if (typeof value === "boolean") return value ? 1 : 0;
        throw new PulseError("Runtime error: inline_c expected a number value.", line);
      },
      toPtr(value) {
        if (Array.isArray(value)) return value;
        if (value === null) return null;
        const id = rt.int(value);
        const block = interpreter.cBlocks.get(id.toString());
        if (!block) {
          throw new PulseError("Runtime error: inline_c used an invalid memory handle.", line);
        }
        return block;
      },
      uintptr(value) {
        if (Array.isArray(value)) {
          let id = interpreter.cPointerIds.get(value);
          if (id === undefined) {
            id = interpreter.nextCBlock;
            interpreter.nextCBlock += 1n;
            interpreter.cBlocks.set(id.toString(), value);
            interpreter.cPointerIds.set(value, id);
          }
          return id;
        }
        return rt.int(value);
      },
      malloc(bytes) {
        const count = rt.int(bytes);
        if (count <= 0n) return null;
        const words = Number((count + 7n) / 8n);
        if (!Number.isFinite(words) || words > 200000000) {
          throw new PulseError("Runtime error: inline_c malloc size is too large for the browser preview.", line);
        }
        const block = new Array(words).fill(0n);
        const id = interpreter.nextCBlock;
        interpreter.nextCBlock += 1n;
        interpreter.cBlocks.set(id.toString(), block);
        interpreter.cPointerIds.set(block, id);
        return block;
      },
      calloc(count, size) {
        return rt.malloc(rt.int(count) * rt.int(size));
      },
      free(value) {
        if (Array.isArray(value)) {
          const id = interpreter.cPointerIds.get(value);
          if (id !== undefined) interpreter.cBlocks.delete(id.toString());
        }
        return null;
      },
      popcount(value) {
        let word = BigInt.asUintN(64, rt.int(value));
        let total = 0n;
        for (let i = 0; i < 2; i += 1) {
          let part = Number(word & 0xffffffffn);
          part = part - ((part >>> 1) & 0x55555555);
          part = (part & 0x33333333) + ((part >>> 2) & 0x33333333);
          part = (part + (part >>> 4)) & 0x0f0f0f0f;
          total += BigInt((part * 0x01010101) >>> 24);
          word >>= 32n;
        }
        return total;
      },
      valueRandomNext() {
        const hi = Math.floor(interpreter.random() * 4294967296);
        const lo = Math.floor(interpreter.random() * 4294967296);
        return (BigInt(hi) << 32n) | BigInt(lo);
      },
      cellGet(name) {
        return env.cellFor(name, line).read(line);
      },
      cellSet(name, value) {
        env.cellFor(name, line, true).write(value, line);
        return value;
      },
      valueToI64(value, message) {
        if (typeof value === "bigint") return value;
        if (typeof value === "number" && Number.isFinite(value)) return BigInt(Math.trunc(value));
        if (typeof value === "boolean") return value ? 1n : 0n;
        const detail = message ? String(message) : "value is not an integer";
        throw new PulseError(`Runtime error: ${detail}.`, line);
      },
      valueAsNumber(value, message) {
        if (typeof value === "number") return value;
        if (typeof value === "bigint") return Number(value);
        if (typeof value === "boolean") return value ? 1 : 0;
        const detail = message ? String(message) : "value is not a number";
        throw new PulseError(`Runtime error: ${detail}.`, line);
      },
      valueIntegerFromI64(value) {
        return Number(rt.int(value));
      },
      valueFloat(value) {
        return Number(rt.num(value));
      },
      cstring(value) {
        if (value === null) return "(null)";
        if (typeof value === "bigint") return value.toString();
        if (Array.isArray(value)) return "[memory]";
        return String(value);
      },
      format(fmt, args) {
        let index = 0;
        return String(fmt).replace(/%[diuoxXfFeEgGcs%]/g, (spec) => {
          if (spec === "%%") return "%";
          const value = args[index++];
          const code = spec[1];
          if (code === "s") return rt.cstring(value);
          if (code === "c") return String.fromCharCode(Number(rt.int(value)));
          if (code === "f" || code === "F") return rt.num(value).toFixed(6);
          if (code === "e" || code === "E") return rt.num(value).toExponential(6);
          if (code === "g" || code === "G") return String(rt.num(value));
          if (code === "x" || code === "X" || code === "o") {
            const base = code === "o" ? 8 : 16;
            const text = rt.int(value).toString(base);
            return code === "X" ? text.toUpperCase() : text;
          }
          return rt.cstring(value);
        });
      },
      puts(...args) {
        interpreter.output.push(rt.cstring(args[0]));
        return 0n;
      },
      printf(...args) {
        const text = rt.format(args[0], args.slice(1));
        interpreter.output.push(text.replace(/\n$/, ""));
        return BigInt(text.length);
      },
      fprintf(...args) {
        const stream = args[0];
        const text = rt.format(args[1], args.slice(2));
        if (stream === "stderr") {
          throw new PulseError(`Runtime error: ${text.replace(/\n$/, "")}`, line);
        }
        interpreter.output.push(text.replace(/\n$/, ""));
        return BigInt(text.length);
      },
      exit(code) {
        throw new PulseError(`Runtime error: inline C called exit(${rt.cstring(code)}).`, line);
      },
      abs(value) {
        if (typeof value === "bigint") return value < 0n ? -value : value;
        return Math.abs(rt.num(value));
      },
      ceil(value) { return Math.ceil(rt.num(value)); },
      floor(value) { return Math.floor(rt.num(value)); },
      round(value) { return Math.round(rt.num(value)); },
      sqrt(value) { return Math.sqrt(rt.num(value)); },
      fabs(value) { return Math.abs(rt.num(value)); },
      pow(a, b) { return Math.pow(rt.num(a), rt.num(b)); },
      sin(value) { return Math.sin(rt.num(value)); },
      cos(value) { return Math.cos(rt.num(value)); },
      tan(value) { return Math.tan(rt.num(value)); },
      log(value) { return Math.log(rt.num(value)); },
      exp(value) { return Math.exp(rt.num(value)); },
      fmin(a, b) { return Math.min(rt.num(a), rt.num(b)); },
      fmax(a, b) { return Math.max(rt.num(a), rt.num(b)); },
      deref(value) {
        if (Array.isArray(value)) return value[0];
        throw new PulseError("Runtime error: inline_c dereference needs a pointer from malloc.", line);
      },
      address() {
        throw new PulseError("Runtime error: inline_c address-of a C local is not supported in the browser preview.", line);
      },
      member(object, name) {
        if (object && typeof object === "object" && name in object) return object[name];
        throw new PulseError(`Runtime error: inline_c cannot read C member '${name}'.`, line);
      },
      call(name) {
        throw new PulseError(
          `Runtime error: inline_c cannot call C function '${name}'. The browser preview has no C compiler or C headers.`,
          line
        );
      },
    };
    return rt;
  }

  function pathCall(name, args, line) {
    const text = () => toText(args[0]);
    const separator = "/";
    switch (name) {
      case "join": {
        const first = text();
        const second = toText(args[1]);
        if (!first) return second;
        if (!second) return first;
        if (/[\\/]$/.test(first) || /^[\\/]/.test(second)) return first + second;
        return first + separator + second;
      }
      case "name": return text().split(/[\\/]/).pop();
      case "stem": {
        const base = text().split(/[\\/]/).pop();
        const dot = base.lastIndexOf(".");
        return dot > 0 ? base.slice(0, dot) : base;
      }
      case "extension": {
        const base = text().split(/[\\/]/).pop();
        const dot = base.lastIndexOf(".");
        return dot > 0 ? base.slice(dot) : "";
      }
      case "directory": {
        const raw = text();
        if (!/[\\/]/.test(raw)) return ".";
        const parts = raw.split(/[\\/]/);
        parts.pop();
        const joined = parts.join(separator);
        return joined === "" ? "/" : joined;
      }
      case "absolute": {
        const normalized = normalizeVirtualPath(text(), line);
        return "/" + normalized;
      }
      case "separator": return separator;
      default:
        throw new PulseError(`Unknown tool 'path.${name}'.`, line);
    }
  }

  function randomCall(generator, name, args, line) {
    switch (name) {
      case "integer": {
        const low = Math.ceil(numberArg(args[0], line));
        const high = Math.floor(numberArg(args[1], line));
        return low + Math.floor(generator() * (high - low + 1));
      }
      case "float": {
        if (args.length === 0) return generator();
        const low = numberArg(args[0], line);
        const high = numberArg(args[1], line);
        return low + generator() * (high - low);
      }
      case "boolean": return generator() < 0.5;
      case "pick": {
        const items = asList(args[0]);
        if (items.length === 0) throw new PulseError("pick() needs a non-empty collection.", line);
        return items[Math.floor(generator() * items.length)];
      }
      case "shuffle": {
        const items = asList(args[0]);
        for (let index = items.length - 1; index > 0; index -= 1) {
          const other = Math.floor(generator() * (index + 1));
          [items[index], items[other]] = [items[other], items[index]];
        }
        return items;
      }
      case "seed":
        return null;
      default:
        throw new PulseError(`Unknown tool 'random.${name}'.`, line);
    }
  }

  /* ----------------------------- graphics ---------------------------- */

  // The names the real compiler accepts, kept the same here.
  const GRAPHICS_COLORS = new Set([
    "black", "white", "red", "green", "blue", "yellow", "orange", "purple",
    "pink", "gray", "grey", "brown", "cyan", "aqua", "magenta", "fuchsia",
    "lime", "navy", "teal", "olive", "silver", "gold", "violet", "indigo",
    "coral", "salmon", "skyblue", "darkgray", "darkgrey", "lightgray", "lightgrey",
  ]);

  const GRAPHICS_KEYS = new Set([
    "space", "enter", "return", "escape", "esc", "left", "right", "up", "down",
    "shift", "control", "ctrl", "tab", "backspace", "delete", "home", "end",
    "pageup", "pagedown",
  ]);

  // The page cannot stop the program for a person to press a key, so the
  // preview stops a game loop after this many frames. The real compiler
  // shows the window until it is closed.
  const GRAPHICS_FRAME_LIMIT = 240;

  function graphicsNumber(value, what, line) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new PulseError(
        `graphics.${what} needs a number, got ${typeName(value)}.`,
        line
      );
    }
    return value;
  }

  function graphicsColor(value, line) {
    const text = toText(value);
    if (/^#[0-9a-fA-F]{3}$/.test(text) || /^#[0-9a-fA-F]{6}$/.test(text)) return text;
    if (GRAPHICS_COLORS.has(text.toLowerCase())) return text.toLowerCase();
    throw new PulseError(
      `Unknown color '${text}'. Use a name like red or a hex color like #ff8800.`,
      line
    );
  }

  function graphicsKeyName(value, line) {
    const text = toText(value);
    const lower = text.toLowerCase();
    if (text.length === 1 && /[a-zA-Z0-9 ]/.test(text)) {
      return lower === " " ? "space" : lower;
    }
    if (GRAPHICS_KEYS.has(lower)) return lower;
    throw new PulseError(
      `Unknown key name '${text}'. Try "left", "space", "enter" or a letter.`,
      line
    );
  }

  function graphicsMouseName(value, line) {
    const text = toText(value).toLowerCase();
    if (text === "left" || text === "1") return "left";
    if (text === "right" || text === "2") return "right";
    if (text === "middle" || text === "3") return "middle";
    throw new PulseError(
      `Unknown mouse button '${text}'. Use "left", "right" or "middle".`,
      line
    );
  }

  class GraphicsState {
    constructor(device) {
      this.device = device || null;
      this.open = false;
      this.width = 0;
      this.height = 0;
      this.frames = 0;
      this.limit = GRAPHICS_FRAME_LIMIT;
    }
  }

  function graphicsNeed(state, member, line) {
    if (!state.open) {
      throw new PulseError(
        `graphics.${member} needs an open window. Call g.open(title, width, height) first.`,
        line
      );
    }
  }

  function graphicsCall(state, member, values, line) {
    const device = state.device;
    const need = (count) => {
      if (values.length !== count) {
        throw new PulseError(
          `graphics.${member} takes ${count} value${count === 1 ? "" : "s"}.`,
          line
        );
      }
    };

    if (member === "open") {
      need(3);
      if (state.open) throw new PulseError("The window is already open.", line);
      const width = Math.trunc(graphicsNumber(values[1], "open", line));
      const height = Math.trunc(graphicsNumber(values[2], "open", line));
      if (width < 1 || height < 1 || width > 4096 || height > 4096) {
        throw new PulseError("graphics.open needs a width and height from 1 to 4096.", line);
      }
      state.open = true;
      state.width = width;
      state.height = height;
      state.frames = 0;
      if (device && device.open) device.open(toText(values[0]), width, height);
      return null;
    }
    if (member === "close") {
      need(0);
      state.open = false;
      if (device && device.close) device.close();
      return null;
    }
    if (member === "running") {
      need(0);
      return state.open && state.frames < state.limit;
    }
    if (member === "width") {
      need(0);
      return state.width;
    }
    if (member === "height") {
      need(0);
      return state.height;
    }
    if (member === "show") {
      need(0);
      if (state.open) {
        state.frames += 1;
        if (device && device.present) device.present();
      }
      return null;
    }
    if (member === "wait") {
      need(1);
      graphicsNumber(values[0], "wait", line);
      return null;
    }
    if (member === "key") {
      need(1);
      graphicsKeyName(values[0], line);
      return false;
    }
    if (member === "mouse") {
      need(1);
      graphicsMouseName(values[0], line);
      return false;
    }
    if (member === "mouse_x" || member === "mouse_y") {
      need(0);
      return 0;
    }

    graphicsNeed(state, member, line);

    const call = (name, args) => {
      if (device && device[name]) device[name].apply(device, args);
    };

    if (member === "clear") {
      need(1);
      call("clear", [graphicsColor(values[0], line)]);
      return null;
    }
    if (member === "pixel") {
      need(3);
      call("pixel", [
        Math.trunc(graphicsNumber(values[0], "pixel", line)),
        Math.trunc(graphicsNumber(values[1], "pixel", line)),
        graphicsColor(values[2], line),
      ]);
      return null;
    }
    if (member === "line") {
      need(5);
      call("line", [
        graphicsNumber(values[0], "line", line),
        graphicsNumber(values[1], "line", line),
        graphicsNumber(values[2], "line", line),
        graphicsNumber(values[3], "line", line),
        graphicsColor(values[4], line),
      ]);
      return null;
    }
    if (member === "rect" || member === "box") {
      need(5);
      call(member, [
        graphicsNumber(values[0], member, line),
        graphicsNumber(values[1], member, line),
        graphicsNumber(values[2], member, line),
        graphicsNumber(values[3], member, line),
        graphicsColor(values[4], line),
      ]);
      return null;
    }
    if (member === "circle" || member === "ring") {
      need(4);
      call(member, [
        graphicsNumber(values[0], member, line),
        graphicsNumber(values[1], member, line),
        graphicsNumber(values[2], member, line),
        graphicsColor(values[3], line),
      ]);
      return null;
    }
    if (member === "text") {
      if (values.length !== 4 && values.length !== 5) {
        throw new PulseError("graphics.text takes 4 or 5 values.", line);
      }
      const size = values.length === 5
        ? graphicsNumber(values[4], "text", line)
        : 18;
      call("text", [
        graphicsNumber(values[0], "text", line),
        graphicsNumber(values[1], "text", line),
        toText(values[2]),
        graphicsColor(values[3], line),
        Math.trunc(size),
      ]);
      return null;
    }
    throw new PulseError(`Unknown tool 'graphics.${member}'.`, line);
  }

  // Draw on a canvas element. The IDE makes one for each run.
  function createCanvasDevice(canvas) {
    let context = null;
    function setup() {
      if (!context) context = canvas.getContext("2d");
      return context;
    }
    return {
      open(title, width, height) {
        canvas.width = width;
        canvas.height = height;
        canvas.style.display = "block";
        context = canvas.getContext("2d");
        context.fillStyle = "black";
        context.fillRect(0, 0, width, height);
      },
      close() { /* the last frame stays on the canvas */ },
      present() { /* the canvas already shows what was drawn */ },
      clear(color) {
        const ctx = setup();
        if (!ctx) return;
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      },
      pixel(x, y, color) {
        const ctx = setup();
        if (!ctx) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      },
      line(x1, y1, x2, y2, color) {
        const ctx = setup();
        if (!ctx) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1 + 0.5, y1 + 0.5);
        ctx.lineTo(x2 + 0.5, y2 + 0.5);
        ctx.stroke();
      },
      rect(x, y, w, h, color) {
        const ctx = setup();
        if (!ctx) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      },
      box(x, y, w, h, color) {
        const ctx = setup();
        if (!ctx) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      },
      circle(x, y, r, color) {
        const ctx = setup();
        if (!ctx) return;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(r, 0), 0, Math.PI * 2);
        ctx.fill();
      },
      ring(x, y, r, color) {
        const ctx = setup();
        if (!ctx) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(r, 0), 0, Math.PI * 2);
        ctx.stroke();
      },
      text(x, y, words, color, size) {
        const ctx = setup();
        if (!ctx) return;
        ctx.fillStyle = color;
        ctx.font = `${size}px "Segoe UI", Arial, sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillText(String(words), x, y);
      },
    };
  }

  function callPulseFunction(pulseFunction, values) {
    // Used by map() and filter(). A fresh interpreter is not needed: the
    // function's closure already points at the running program.
    const interpreter = currentInterpreter;
    return interpreter.callFunction(
      pulseFunction,
      values.map((value) => ({ name: null, value })),
      null
    );
  }

  let currentInterpreter = null;

  /* ------------------------------------------------------------------ */
  /* Library modules: use <name> -> <alias>                             */
  /* ------------------------------------------------------------------ */

  // Groups built into the runtime. `use math -> m` only gives the group a
  // second name, so `m.sqrt(4)` becomes `math.sqrt(4)`.
  const MODULE_GROUPS = new Set(["math", "time", "graphics"]);

  // One line: `use ml -> nn`, with an optional semicolon or comment.
  const USE_LINE =
    /^\s*use\s+([A-Za-z_]\w*)\s*->\s*([A-Za-z_]\w*)\s*;?\s*(?:#.*)?$/;

  // Walk the code word by word. Plain strings and comments pass through
  // unchanged, so a text such as "kind": "dense" keeps its letters.
  // The {..} parts of an f-string are code, so they are walked too.
  function rewriteCode(text, handleWord) {
    const source = String(text);
    let out = "";
    let i = 0;
    while (i < source.length) {
      const ch = source[i];
      if (ch === '"' || ch === "'") {
        const quote = ch;
        const before = out.length > 1 ? out[out.length - 2] : "";
        const isFormat = out[out.length - 1] === "f" && !/[A-Za-z0-9_]/.test(before);
        out += quote;
        i += 1;
        let depth = 0;
        while (i < source.length) {
          const inner = source[i];
          if (inner === "\\" && i + 1 < source.length) {
            out += inner + source[i + 1];
            i += 2;
            continue;
          }
          if (isFormat && depth === 0 && inner === "{") {
            if (source[i + 1] === "{") {
              out += "{{";
              i += 2;
              continue;
            }
            depth = 1;
            i += 1;
            let inside = "";
            while (i < source.length && depth > 0) {
              const piece = source[i];
              if (piece === "{") depth += 1;
              if (piece === "}") {
                depth -= 1;
                if (depth === 0) {
                  i += 1;
                  break;
                }
              }
              inside += piece;
              i += 1;
            }
            out += "{" + rewriteCode(inside, handleWord) + "}";
            continue;
          }
          out += inner;
          i += 1;
          if (inner === quote) break;
        }
        continue;
      }
      if (ch === "#") {
        while (i < source.length && source[i] !== "\n") {
          out += source[i];
          i += 1;
        }
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let word = ch;
        let end = i + 1;
        while (end < source.length && /[A-Za-z0-9_]/.test(source[end])) {
          word += source[end];
          end += 1;
        }
        const answer = handleWord(word, end, source);
        out += answer.text;
        i = answer.next;
        continue;
      }
      out += ch;
      i += 1;
    }
    return out;
  }

  // Every function of a module gets the prefix in front of its name, and so
  // does every call inside the module that uses one of those functions.
  function namespaceLibrary(body, prefix) {
    const names = new Set();
    const pattern = /^func\s+([A-Za-z_]\w*)/gm;
    let found;
    while ((found = pattern.exec(body)) !== null) names.add(found[1]);
    // Top-level module variables are readable through the alias too,
    // for example `h.factor` after `let factor = 10`.
    let depth = 0;
    for (const rawLine of body.split(/\r?\n/)) {
      const noComment = rawLine.replace(/#.*$/, "");
      const bare = noComment.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
      const line = noComment.trim();
      if (depth === 0) {
        const match = /^(?:let|const|var)\s*(?::[^\s=]+)?\s*(.*)$/.exec(line);
        if (match) {
          const beforeValue = match[1].split("=")[0];
          for (const part of beforeValue.split(",")) {
            const nameMatch = /^\s*\*?\s*([A-Za-z_]\w*)/.exec(part);
            if (nameMatch) names.add(nameMatch[1]);
          }
        }
      }
      for (const ch of bare) {
        if (ch === "{") depth += 1;
        else if (ch === "}" && depth > 0) depth -= 1;
      }
    }
    return rewriteCode(body, function (word, end) {
      return { text: names.has(word) ? prefix + "_" + word : word, next: end };
    });
  }

  // The preview shows the value of a bare call to a user function. Real Pulse
  // does not, and library code makes many such calls. Give each of them a
  // place to land instead, so the screen stays clean.
  function quietBareCalls(body, prefix) {
    const lines = body.split("\n");
    const out = [];
    for (const line of lines) {
      const match = /^(\s*)([A-Za-z_]\w*)\(([\s\S]*)\)$/.exec(line);
      if (match && match[2].indexOf(prefix + "_") === 0) {
        out.push(match[1] + "__pulse_ignored = " + match[2] + "(" + match[3] + ")");
      } else {
        out.push(line);
      }
    }
    return out.join("\n");
  }

  // In a program, `nn.dense(...)` becomes `nn_dense(...)`.
  // Inside a module, `u.twice(...)` becomes `<prefix>_u_twice(...)`.
  function namespaceCalls(source, alias, prefix) {
    const head = prefix || alias;
    return rewriteCode(source, function (word, end, code) {
      if (word !== alias) return { text: word, next: end };
      let dot = end;
      while (dot < code.length && code[dot] === " ") dot += 1;
      if (code[dot] !== ".") return { text: word, next: end };
      dot += 1;
      while (dot < code.length && code[dot] === " ") dot += 1;
      if (dot >= code.length || !/[A-Za-z_]/.test(code[dot])) {
        return { text: word, next: end };
      }
      let member = code[dot];
      let after = dot + 1;
      while (after < code.length && /[A-Za-z0-9_]/.test(code[after])) {
        member += code[after];
        after += 1;
      }
      return { text: head + "_" + member, next: after };
    });
  }

  // `use math -> m` gives a built-in group a second name, so `m.sqrt(4)`
  // becomes `math.sqrt(4)`.
  function renameGroup(source, alias, group) {
    return rewriteCode(source, function (word, end, code) {
      if (word !== alias) return { text: word, next: end };
      let at = end;
      while (at < code.length && code[at] === " ") at += 1;
      if (code[at] !== ".") return { text: word, next: end };
      return { text: group, next: at };
    });
  }

  function moduleBody(name, libraries, files) {
    if (Object.prototype.hasOwnProperty.call(libraries, name)) {
      return String(libraries[name]);
    }
    if (files) {
      const candidates = [name + ".pulse", name];
      for (const candidate of candidates) {
        try {
          if (files.isFile(candidate)) return files.load(candidate);
        } catch (error) {
          // Try the next name.
        }
      }
    }
    return null;
  }

  // Expand one module: its own `use` lines first, then its function names.
  // A module that this module uses is placed before it, and its names keep
  // both aliases, so two modules cannot clash. `stack` stops circular use.
  function expandModule(name, prefix, libraries, stack, files) {
    const body = moduleBody(name, libraries, files);
    if (body === null) return "";
    const kept = [];
    const parts = [];
    const renames = [];
    for (const line of body.split(/\r?\n/)) {
      const match = USE_LINE.exec(line);
      if (!match) {
        kept.push(line);
        continue;
      }
      const innerName = match[1];
      const innerAlias = match[2];
      kept.push("");
      if (MODULE_GROUPS.has(innerName)) {
        renames.push([innerAlias, innerName, true]);
      } else if (moduleBody(innerName, libraries, files) !== null) {
        if (stack.indexOf(innerName) === -1) {
          parts.push(
            expandModule(
              innerName,
              prefix + "_" + innerAlias,
              libraries,
              stack.concat([innerName]),
              files
            )
          );
          renames.push([innerAlias, prefix + "_" + innerAlias, false]);
        }
      } else {
        // Leave the line: the parser reports the missing module.
        kept[kept.length - 1] = line;
      }
    }
    let text = kept.join("\n");
    for (const [innerAlias, target, isGroup] of renames) {
      text = isGroup
        ? renameGroup(text, innerAlias, target)
        : namespaceCalls(text, innerAlias, target);
    }
    text = quietBareCalls(namespaceLibrary(text, prefix), prefix);
    return parts.concat([text]).join("\n\n");
  }

  // Replace each `use <name> -> <alias>` line with the module itself.
  // Built-in groups get a second name. A name that is not available is left
  // alone, so the parser can report it.
  function expandLibraries(source, libraries, files) {
    const text = String(source);
    const libs = libraries || {};
    const kept = [];
    const parts = [];
    const renames = [];
    for (const line of text.split(/\r?\n/)) {
      const match = USE_LINE.exec(line);
      if (!match) {
        kept.push(line);
        continue;
      }
      const name = match[1];
      const alias = match[2];
      if (MODULE_GROUPS.has(name)) {
        kept.push("");
        renames.push([alias, name, true]);
      } else if (moduleBody(name, libs, files) !== null) {
        kept.push("");
        parts.push(expandModule(name, alias, libs, [name], files));
        renames.push([alias, alias, false]);
      } else {
        kept.push(line);
      }
    }
    if (parts.length === 0 && renames.length === 0) return text;
    let program = kept.join("\n");
    for (const [alias, target, isGroup] of renames) {
      program = isGroup
        ? renameGroup(program, alias, target)
        : namespaceCalls(program, alias, target);
    }
    return "let __pulse_ignored = 0\n" + parts.join("\n\n") + "\n\n" + program;
  }

  /* ------------------------------------------------------------------ */
  /* Public entry point                                                 */
  /* ------------------------------------------------------------------ */

  function runPulse(source, options) {
    const output = [];
    const files = (options && options.files) || createFileSystem();
    try {
      const libraries = options && options.libraries;
      const tokens = lex(expandLibraries(source, libraries, files));
      const parser = new Parser(tokens);
      const statements = parser.parseProgram();
      const interpreter = new Interpreter(options && options.graphics, files, options);
      currentInterpreter = interpreter;
      interpreter.output = output;
      interpreter.run(statements);
      return { output, error: null, line: null, files };
    } catch (error) {
      if (error instanceof PulseError) {
        return { output, error: error.message, line: error.line || null, files };
      }
      return { output, error: `Internal preview error: ${error.message}`, line: null, files };
    } finally {
      currentInterpreter = null;
    }
  }

  return {
    run: runPulse,
    createFileSystem: createFileSystem,
    createCanvasDevice: createCanvasDevice,
    version: "0.9.4-preview",
    unsupported: [
      "match",
      "generators (yield)",
      "arbitrary C headers and C library calls from inline_c (common inline C statements, puts, printf and malloc pointers work)",
      "inline assembly except nop",
      "raw TCP sockets from net.connect (the browser preview gives a local handle only)",
      "very large integers above 2^53",
    ],
  };
});
