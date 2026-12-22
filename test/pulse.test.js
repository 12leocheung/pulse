// Tests for the browser preview interpreter (site/pulse.js).
// Run with: node --test test/
const test = require("node:test");
const assert = require("node:assert");
const Pulse = require("../pulse.js");

function outputOf(source) {
  const result = Pulse.run(source);
  assert.equal(result.error, null, `unexpected error: ${result.error}`);
  return result.output.join("\n");
}

function errorOf(source) {
  const result = Pulse.run(source);
  assert.ok(result.error, "expected an error");
  return result.error;
}

test("output and values", () => {
  assert.equal(outputOf('output("Hello!")'), "Hello!");
  assert.equal(outputOf("output(2 + 3, 7 - 4, 6 * 7)"), "5 3 42");
  assert.equal(outputOf("output()"), "");
  assert.equal(outputOf("output([1, 2, 3])"), "[collection: list, length=3]");
  assert.equal(outputOf("output(none)"), "none");
  assert.equal(outputOf("output(true, false)"), "true false");
});

test("the ml library runs as a module", () => {
  const libraries = require("../libraries.js");
  const run = (source) => {
    const result = Pulse.run(source, { libraries });
    assert.equal(result.error, null, `unexpected error: ${result.error}`);
    return result.output.join("\n");
  };

  assert.equal(
    run('use ml -> nn\noutput(nn.layer_count(nn.sequential([nn.dense(2, 3), nn.relu()])))\noutput(nn.vocab_size(nn.tokenizer("abc")))'),
    "2\n3"
  );

  // A different alias works too, and every training step stays quiet.
  assert.equal(run("use ml -> brain\noutput(brain.sigmoid_of(0.0))"), "0.5");
  assert.equal(
    run([
      "use ml -> nn",
      "let xs = [[0.0], [1.0]]",
      "let ys = [[0.0], [1.0]]",
      "let net = nn.sequential([nn.dense(1, 2), nn.relu(), nn.dense(2, 1), nn.sigmoid()])",
      "net = nn.train(net, xs, ys, 40, 0.5)",
      "output(nn.history(net).length())",
      'output(f"{nn.predict(net, [0.0])[0] < nn.predict(net, [1.0])[0]}")',
    ].join("\n")),
    "40\ntrue"
  );
});

test("modules: an alias for math and time", () => {
  assert.equal(outputOf("use math -> m\noutput(m.sqrt(81), m.floor(3.7))\noutput(math.sqrt(81))"), "9 3\n9");
  assert.equal(outputOf("use time -> t\noutput(t.now() > 1600000000)"), "true");
});

test("modules: any library text, and a library that uses another", () => {
  const libraries = {
    util: "func twice(x) {\n    return x * 2\n}",
    logic: "use util -> u\n\nfunc quad(x) {\n    return u.twice(u.twice(x))\n}",
  };
  const run = (source) => {
    const result = Pulse.run(source, { libraries });
    assert.equal(result.error, null, `unexpected error: ${result.error}`);
    return result.output.join("\n");
  };

  assert.equal(run("use util -> u\noutput(u.twice(21))"), "42");
  assert.equal(run("use logic -> lg\noutput(lg.quad(2))"), "8");
  assert.equal(run("use logic -> lg\nuse util -> u\noutput(lg.quad(3), u.twice(5))"), "12 10");
});

test("numbers", () => {
  assert.equal(
    outputOf("output(10 / 4)\noutput(7 // 2)\noutput(-7 // 2)\noutput(-7 % 3)\noutput(2 ** 10)"),
    "2.5\n3\n-4\n2\n1024"
  );
  assert.equal(outputOf("output(1.0 / 3.0)"), "0.333333333333333");
  assert.equal(outputOf("output(0.1 + 0.2)"), "0.3");
  assert.equal(outputOf("output(100.0)"), "100");
  assert.equal(outputOf("output(2 ** 3 ** 2)"), "512");
  assert.equal(outputOf("output((2 + 3) * 4, 2 + 3 * 4)"), "20 14");
});

test("text", () => {
  assert.equal(
    outputOf('let name = "Leo"\noutput(f"Hello {name}")\noutput(f"{{braces}} and {2 + 3}")'),
    "Hello Leo\n{braces} and 5"
  );
  assert.equal(outputOf('output("pulse".upper(), "PULSE".lower(), "  hi  ".trim())'), "PULSE pulse hi");
  assert.equal(outputOf('output("a,b,c".split(",")[1])'), "b");
  assert.equal(outputOf('output("abc".replace("b", "X"))'), "aXc");
  assert.equal(outputOf('output("pulse".find("l"), "pulse".find("z"))'), "2 -1");
  assert.equal(outputOf('output("ab".repeat(3), "pulse".reverse())'), "ababab eslup");
  assert.equal(outputOf('output("7".pad_left(3, "0"), "7".pad_right(3, "."))'), "007 7..");
  assert.equal(outputOf('output("Hello"[1], "Hello"[1:3], "Hello"[::-1])'), "e el olleH");
  assert.equal(outputOf('output(" one   two ".words().length())'), "2");
  assert.equal(outputOf('output("42".to_integer(), "2.5".to_float(), (7).to_string())'), "42 2.5 7");
});

test("collections", () => {
  assert.equal(
    outputOf("let items = [10, 20, 30]\noutput(items[0], items[-1], items.length())"),
    "10 30 3"
  );
  assert.equal(
    outputOf("let a = [3, 1, 2]\na.sort()\noutput(a.join(\",\"))\na.reverse()\noutput(a.join(\",\"))"),
    "1,2,3\n3,2,1"
  );
  assert.equal(outputOf("output([3, 1, 3].unique().join(\",\"))"), "3,1");
  assert.equal(outputOf("output([3, 1].sorted().join(\",\"), [3, 1].sum(), [4, 9].max())"), "1,3 4 9");
  assert.equal(outputOf("let d = {\"a\": 1}\nd[\"b\"] = 2\noutput(d.length(), d.get(\"c\", 0))"), "2 0");
  assert.equal(outputOf("let d = {\"ada\": 36}\noutput(d.keys().join(\",\"), d.items()[0][1])"), "ada 36");
  assert.equal(outputOf("let s = set{1, 2, 2, 3}\noutput(s.length(), s contains 2)"), "3 true");
  assert.equal(
    outputOf("output(set{1, 2, 3}.merge(set{3, 4}).to_list().sorted().join(\",\"))"),
    "1,2,3,4"
  );
  assert.equal(outputOf("output([1, 2] contains 2, \"abc\" contains \"b\")"), "true true");
});

test("slices and comprehensions", () => {
  assert.equal(outputOf("let v = [10, 20, 30, 40, 50]\noutput(v[1:4].join(\",\"))"), "20,30,40");
  assert.equal(outputOf("let v = [10, 20, 30]\noutput(v[::-1].join(\",\"))"), "30,20,10");
  assert.equal(outputOf("let v = [10, 20, 30, 40, 50]\noutput(v[::2].join(\",\"))"), "10,30,50");
  assert.equal(
    outputOf("let ns = [1, 2, 3, 4]\nlet e = [loop n in ns {n * n} if n % 2 == 0]\noutput(e.join(\",\"))"),
    "4,16"
  );
});

test("conditions", () => {
  assert.equal(
    outputOf("let age = 14\nif age >= 18 {\n output(\"adult\")\n} else if age >= 13 {\n output(\"teen\")\n} else {\n output(\"child\")\n}"),
    "teen"
  );
  assert.equal(
    outputOf("let score = 70\nif score >= 50 => passed {\n output(\"pass\")\n} else {\n output(\"fail\")\n}\noutput(passed)"),
    "pass\ntrue"
  );
});

test("loops", () => {
  assert.equal(outputOf("loop i in range(3) { output(i) }"), "0\n1\n2");
  assert.equal(outputOf("loop i in range(0, 10, 3) { output(i) }"), "0\n3\n6\n9");
  assert.equal(outputOf("loop i in range(3, 0, -1) { output(i) }"), "3\n2\n1");
  assert.equal(
    outputOf("loop i in range(6) {\n if i == 1 { skip }\n if i == 4 { break }\n output(i)\n}"),
    "0\n2\n3"
  );
  assert.equal(
    outputOf("let n = 0\nloop while n < 3 {\n n += 1\n output(n)\n}"),
    "1\n2\n3"
  );
  assert.equal(outputOf("loop c in \"ab\" { output(c) }"), "a\nb");
});

test("functions", () => {
  assert.equal(outputOf("func add(a, b) {\n return a + b\n}\noutput(add(20, 22))"), "42");
  assert.equal(
    outputOf("func greet(name = \"World\", punctuation = \"!\") {\n return \"Hello \" + name + punctuation\n}\noutput(greet(), greet(\"Pulse\", \"?\"), greet(name = \"Ada\"))"),
    "Hello World! Hello Pulse? Hello Ada!"
  );
  assert.equal(
    outputOf("func total(start, ...values) {\n let r = start\n loop v in values { r += v }\n return r\n}\noutput(total(10, 1, 2, 3))"),
    "16"
  );
  assert.equal(
    outputOf("func coords() { return 12, 24 }\nlet a, b = coords()\noutput(a, b)"),
    "12 24"
  );
  assert.equal(
    outputOf("func factorial(n) {\n if n <= 1 { return 1 }\n return n * factorial(n - 1)\n}\noutput(factorial(5))"),
    "120"
  );
  assert.equal(outputOf("let m = 3\nlet f = func(v) => v * m\noutput(f(5))"), "15");
  assert.equal(outputOf("func double(v) { return v * 2 }\ndouble(21)"), "42");
  assert.equal(outputOf("func work() {\n defer { output(\"clean\") }\n output(\"work\")\n}\nwork()"), "work\nclean");
});

test("classes, structs, unions and enums", () => {
  assert.equal(
    outputOf(
      'class Player {\n let name = "unknown"\n let health = 100\n func damage(this, amount) {\n  this.health = this.health - amount\n  return this.health\n }\n}\nlet p = new Player("Ada", 80)\noutput(p.name, p.damage(25))'
    ),
    "Ada 55"
  );
  assert.equal(
    outputOf("class Maths {\n func max_health() { return 100 }\n}\noutput(Maths.max_health())"),
    "100"
  );
  assert.equal(
    outputOf("struct Point {\n let x = 0\n let y = 0\n}\nlet p = new Point(10, 20)\noutput(p.x, p.y)"),
    "10 20"
  );
  assert.equal(
    outputOf('union Number {\n let integer = 0\n let decimal = 0.0\n}\nlet v = new Number("integer", 12)\noutput(v.integer)'),
    "12"
  );
  assert.equal(
    outputOf("enum Direction { north\n south\n east = 10\n west }\noutput(Direction.north, Direction.east, Direction.west)"),
    "0 10 11"
  );
  assert.equal(
    outputOf("class Vector {\n let x = 0\n func add(this, other) { return new Vector(this.x + other.x) }\n}\nlet a = new Vector(7)\nlet b = new Vector(5)\noutput((a + b).x)"),
    "12"
  );
});

test("errors and try", () => {
  assert.equal(
    outputOf('try {\n error("boom")\n} catch problem {\n output("Caught:", problem.trim())\n}\noutput("after")'),
    "Caught: boom\nafter"
  );
  assert.equal(
    outputOf('try {\n let v = [10]\n output(v[8])\n} catch p {\n output("bad index")\n}'),
    "bad index"
  );
  assert.equal(errorOf('output("a" + 1)'), "Runtime error: operator + requires a number.");
  assert.equal(errorOf("output([1][5])"), "Runtime error: collection index out of range.");
  assert.equal(errorOf("output(missing)"), "Unknown variable 'missing'. Declare it with let or assign it first.");
  assert.match(errorOf('error("x")'), /x/);
  assert.equal(
    outputOf('try {\n output("try")\n error("boom")\n} catch p {\n output("catch")\n} finally {\n output("finally")\n}'),
    "try\ncatch\nfinally"
  );
});

test("iterators", () => {
  assert.equal(outputOf("let it = iter([1, 2])\noutput(next(it), next(it, \"end\"))"), "1 2");
  assert.equal(
    outputOf("let it = iter(range(6)).filter(func(v) => v % 2 == 0).map(func(v) => v * 3)\nloop v in it { output(v) }"),
    "0\n6\n12"
  );
});

test("tool groups", () => {
  assert.equal(outputOf("output(math.sqrt(81), math.round(2.6), math.clamp(15, 0, 10))"), "9 3 10");
  assert.equal(outputOf("output(math.min(3, 7), math.pow(2, 10), math.hypot(3, 4))"), "3 1024 5");
  assert.equal(outputOf('output(text.code("A"), text.character(66), text.hex("Hi"))'), "65 B 4869");
  assert.equal(outputOf('output(text.base64_encode("Pulse"))'), "UHVsc2U=");
  assert.equal(
    outputOf('let d = {"name": "Ada", "age": 36}\noutput(json.encode(d))\noutput(json.decode(json.encode(d))["age"])'),
    '{"name":"Ada","age":36}\n36'
  );
  assert.equal(outputOf('output(path.join("data", "notes.txt"), path.extension("a.txt"))'), "data/notes.txt .txt");
  assert.equal(outputOf('random.seed(42)\nlet r = random.integer(1, 6)\noutput(r >= 1 and r <= 6)'), "true");
  assert.equal(outputOf("output(time.now() > 1600000000)"), "true");
  assert.equal(outputOf("output(time.milliseconds() > 1600000000000)"), "true");
  assert.equal(outputOf("time.wait(0.01)\ntime.wait()\noutput(1)"), "1");
  assert.match(errorOf('time.wait("soon")'), /needs a number of seconds/);
  assert.match(errorOf("time.wait(1, 2)"), /zero or one number/);
});

test("preview limits give clear messages", () => {
  assert.match(errorOf("match 1 {\n case 1 { output(1) }\n}"), /not supported in the browser preview/);
  assert.match(errorOf('use helpers -> h'), /The module 'helpers' was not found/);
  assert.match(errorOf('inline_asm("mov eax, 1")'), /can only skip with nop/);
  assert.match(errorOf("print(\"hi\")"), /Unknown (function|variable) 'print'/);
});

test("virtual files, folders and path tools", () => {
  const fs = Pulse.createFileSystem();
  const result = Pulse.run(`
output(file.exists("notes.txt"))
file.save("notes.txt", "hello")
file.add("notes.txt", " world")
output(file.load("notes.txt"), file.size("notes.txt"))
let info = file.info("notes.txt")
output(info["exists"], info["size"], info["is_file"], info["is_directory"])
directory.create("projects")
file.save("projects/a.txt", "A")
let top = directory.list(".")
let inside = directory.list("projects")
output(top contains "notes.txt", top contains "projects")
output(inside contains "a.txt")
output(file.exists("projects"), file.info("projects")["is_directory"])
output(path.join("projects", "a.txt"), path.absolute("projects/a.txt"), path.separator())
output(file.remove("notes.txt"), file.exists("notes.txt"))
`, { files: fs });
  assert.equal(result.error, null, `unexpected error: ${result.error}`);
  assert.equal(
    result.output.join("\n"),
    [
      "false",
      "hello world 11",
      "true 11 true false",
      "true true",
      "true",
      "true true",
      "projects/a.txt /projects/a.txt /",
      "true false",
    ].join("\n")
  );
  assert.equal(fs.load("projects/a.txt"), "A");
  assert.equal(fs.exists("notes.txt"), false);

  fs.createDir("empty");
  assert.throws(() => fs.removeDir("projects"), /cannot remove directory/);
  fs.rename("projects/a.txt", "projects/b.txt");
  assert.equal(fs.load("projects/b.txt"), "A");

  const restored = Pulse.createFileSystem();
  restored.restore(fs.serialize());
  assert.equal(restored.load("projects/b.txt"), "A");
  assert.equal(restored.isDirectory("projects"), true);
  assert.equal(restored.isDirectory("empty"), true);
});

test("error messages for missing files and folders", () => {
  assert.match(errorOf('file.load("missing.txt")'), /cannot open file 'missing\.txt' for reading/);
  assert.match(errorOf('file.remove("missing.txt")'), /cannot remove file 'missing\.txt'/);
  assert.match(errorOf('directory.list("missing")'), /cannot list directory 'missing'/);
  assert.match(errorOf('directory.create("a/b")'), /cannot create directory 'a\/b'/);
  assert.match(errorOf('file.save("a/b.txt", "x")'), /cannot open file 'a\/b\.txt' for writing/);
});

test("modules load from the virtual files", () => {
  const fs = Pulse.createFileSystem();
  fs.save("numbers.pulse", "func increment(x) { return x + 1 }\n");
  fs.save("helpers.pulse", "use numbers -> n\nlet factor = 10\nfunc double_after_increment(x) { return n.increment(x) * 2 }\n");
  const result = Pulse.run(
    "use helpers -> h\noutput(h.double_after_increment(20))\noutput(h.factor)",
    { files: fs }
  );
  assert.equal(result.error, null, `unexpected error: ${result.error}`);
  assert.equal(result.output.join("\n"), "42\n10");
});

test("pointers, fixed arrays and memory tools", () => {
  assert.equal(
    outputOf(`
let:int32[4] values = [10, 20, 30, 40]
let first = &values[0]
output(memory.read(first))
output(memory.read(first + 1))
let third = first + 2
output(memory.read(third))
memory.write(first + 1, 99)
output(values[1])
`),
    "10\n20\n30\n99"
  );
  assert.equal(
    outputOf(`
let x = 3
let *y = &x
output(*y)
x = 4
output(*y)
memory.write(y, 6)
output(x)
`),
    "3\n4\n6"
  );
  assert.equal(
    outputOf(`
let x = 3
let y = &x
let z = *y
x = 9
output(z)
`),
    "9"
  );
  assert.match(errorOf("let:int32[3] values = [1, 2]\noutput(values)"), /requires 3 item\(s\), but received 2/);
  assert.match(
    errorOf("let:int32[2] values = [10, 20]\nlet first = &values[0]\noutput(memory.read(first + 2))"),
    /outside the array bounds/
  );
  assert.match(
    errorOf("func f() {\n let stack value = 123\n return &value\n}\nlet p = f()\noutput(memory.read(p))"),
    /points to freed memory/
  );
  assert.match(
    errorOf("let item = 12\nlet address = &item\nmemory.free(address)\noutput(item)"),
    /variable 'item' does not exist \(it was freed\)/
  );
  assert.match(
    errorOf("let x = 3\nlet y = &x\nmemory.free(x)\noutput(y)"),
    /points to freed memory/
  );
  assert.equal(
    outputOf(`
let source = 42
let copied = 0
let moved = 0
memory.copy(&copied, &source)
memory.move(&moved, &source)
output(copied, moved, source)
`),
    "42 42 42"
  );
  const heap = Pulse.run(`
func make_pointer() {
    let heap value = 456
    return &value
}
let pointer = make_pointer()
output(memory.read(pointer))
`);
  assert.equal(heap.error, null, `unexpected error: ${heap.error}`);
  assert.equal(heap.output.join("\n"), "456");
  assert.match(errorOf("let stack temporary = 5"), /only available inside functions/);
});

test("init checks, time.wait and net tools", () => {
  assert.equal(outputOf("init.alloc(1024)\ninit.gc(false)\ninit.alignment(64)\noutput(comptime(6 * 7 + 1))"), "43");
  assert.match(errorOf("init.gc(1)"), /init\.gc expects true or false/);
  assert.match(errorOf("init.alignment(6)"), /power of two at least sizeof\(void\*\)/);
  assert.match(errorOf("init.alloc(-1)"), /valid positive byte count/);

  const started = Date.now();
  assert.equal(outputOf("time.wait(0.05)\noutput(1)"), "1");
  assert.ok(Date.now() - started >= 35, "time.wait did not pause");
  assert.match(errorOf("time.wait(-1)"), /zero or more/);
  assert.match(errorOf("time.wait(86401)"), /limited to one day/);

  const fetched = Pulse.run('output(net.get("https://example.test/x"))', {
    netGet: (url) => "ok " + url,
  });
  assert.equal(fetched.error, null, `unexpected error: ${fetched.error}`);
  assert.equal(fetched.output.join("\n"), "ok https://example.test/x");
  assert.match(errorOf('net.get("ftp://example.test/x")'), /supports http/);
  assert.equal(outputOf('let s = net.connect("127.0.0.1", 80)\nlet sent = net.send(s, "hello")\nlet reply = net.receive(s, 100)\nnet.close(s)\noutput(sent, reply == "")'), "5 true");
  assert.match(errorOf('net.connect("127.0.0.1", 70000)'), /between 1 and 65535/);
});

test("operator overloading for equals", () => {
  assert.equal(
    outputOf(`
class Point {
    let x = 0
    func equals(this, other) {
        return this.x == other.x
    }
}
let a = new Point(2)
let b = new Point(2)
let c = new Point(3)
output(a == b, a != b, a == c, a != c)
`),
    "true false false true"
  );
});

test("multi assignment and swapping", () => {
  assert.equal(outputOf("let a = 1\nlet b = 2\na, b = b, a\noutput(a, b)"), "2 1");
  assert.equal(outputOf("let x, y = 7\noutput(x, y)"), "7 7");
  assert.equal(outputOf("a, b = 1, 2\noutput(a, b)"), "1 2");
});

test("book details", () => {
  assert.equal(
    outputOf("let total = 10\ntotal += 5\ntotal -= 3\ntotal *= 2\ntotal //= 4\ntotal **= 2\noutput(total)"),
    "36"
  );
  assert.equal(
    outputOf("let items = [10, 20, 30, 10]\noutput(items.find(20), items.find(99), items.count(10))\noutput(items.first(), items.last())"),
    "1 -1 2\n10 10"
  );
  assert.equal(
    outputOf(
      "class Counter {\n let current = 0\n let stop = 0\n func iter(this) { return this }\n func next(this) {\n  if this.current >= this.stop { return none }\n  let result = this.current\n  this.current = this.current + 1\n  return result\n }\n}\nloop item in new Counter(2, 5) { output(item) }"
    ),
    "2\n3\n4"
  );
  assert.equal(outputOf("let volatile status = 0\nstatus = 1\noutput(status)"), "1");
  assert.equal(outputOf("let a = 17\na //= 5\noutput(a)"), "3");
  assert.equal(outputOf("let n = 3\nn **= 2\noutput(n)"), "9");
  assert.equal(
    outputOf('c.include("stdio.h")\ninline_c("puts(\\"Hello from inline C\\");")\ninline_asm("nop")\noutput("done")'),
    "Hello from inline C\ndone"
  );
});

test("inline C runs common statements, pointers and Pulse cells", () => {
  const source = `
func count_bits(bits) {
    let count = 0
    inline_c('{
        uint64_t _bits = (uint64_t)value_to_i64(cell_get(var_bits), "");
        uint64_t _n = (_bits + 63) / 64;
        uint64_t _total = 0;
        for (uint64_t _i = 0; _i < _n; _i++) {
            uint64_t _word = value_random_next();
            _total += (uint64_t)__builtin_popcountll(_word);
        }
        cell_set(var_count, value_integer_from_i64((int64_t)_total));
    }')
    return count
}
func make_vector() {
    let handle = 0
    inline_c('{
        uint64_t *_p = (uint64_t *)malloc(sizeof(uint64_t) * 4u);
        _p[0] = 7u;
        _p[1] = 9u;
        cell_set(var_handle, value_integer_from_i64((int64_t)(uintptr_t)_p));
    }')
    return handle
}
func read_vector(vector) {
    let total = 0
    inline_c('{
        uint64_t *_p = (uint64_t *)(uintptr_t)value_to_i64(cell_get(var_vector), "");
        cell_set(var_total, value_integer_from_i64((int64_t)(_p[0] + _p[1])));
    }')
    return total
}
inline_c('{
    int n = 5;
    while (n > 0) {
        n--;
    }
    printf("count=%d\\n", n);
}')
let counts = count_bits(128)
output(counts >= 0 and counts <= 128)
let vector = make_vector()
output(read_vector(vector))
inline_c('puts("hello from C");')
`;
  const result = Pulse.run(source);
  assert.equal(result.error, null, `unexpected error: ${result.error}`);
  assert.equal(result.output.join("\n"), "count=0\ntrue\n16\nhello from C");
  assert.match(
    Pulse.run('inline_c("made_up_function();")').error,
    /inline_c cannot call C function 'made_up_function'/
  );
});

test("constants and errors", () => {
  assert.match(errorOf('const t = "a"\nt = "b"'), /cannot change constant/);
  assert.match(errorOf("age = 14"), /Cannot assign to undeclared variable/);
});

function recordingDevice() {
  const calls = [];
  const device = { calls };
  for (const name of ["open", "close", "present", "clear", "pixel", "line", "rect", "box", "circle", "ring", "text"]) {
    device[name] = (...args) => calls.push([name, ...args]);
  }
  return device;
}

test("graphics: drawing calls reach the canvas device", () => {
  const device = recordingDevice();
  const result = Pulse.run(`use graphics -> g
g.open("Picture", 400, 280)
g.clear("#102030")
g.circle(320, 60, 34, "gold")
g.rect(60, 140, 140, 100, "skyblue")
g.box(60, 100, 140, 140, "white")
g.line(0, 0, 10, 10, "red")
g.pixel(1, 2, "cyan")
g.ring(10, 10, 5, "silver")
g.text(60, 250, "Hi", "white", 18)
output(g.width(), g.height())
g.show()
output(g.key("left"), g.mouse("left"), g.mouse_x(), g.mouse_y())
g.close()
output(g.running())
`, { graphics: device });
  assert.equal(result.error, null, `unexpected error: ${result.error}`);
  assert.equal(result.output.join("\n"), "400 280\nfalse false 0 0\nfalse");
  assert.deepEqual(
    device.calls.map((call) => call[0]),
    ["open", "clear", "circle", "rect", "box", "line", "pixel", "ring", "text", "present", "close"]
  );
  assert.deepEqual(device.calls[0], ["open", "Picture", 400, 280]);
  assert.deepEqual(device.calls[2], ["circle", 320, 60, 34, "gold"]);
  assert.deepEqual(device.calls[8], ["text", 60, 250, "Hi", "white", 18]);
});

test("graphics: a game loop stops after 240 frames, and mistakes are clear", () => {
  const device = recordingDevice();
  const result = Pulse.run(`use graphics -> g
g.open("Loop", 100, 100)
let n = 0
loop while g.running() {
    n += 1
    g.clear("black")
    g.rect(n, 10, 5, 5, "red")
    g.show()
}
output("frames", n)
g.close()
`, { graphics: device });
  assert.equal(result.error, null, `unexpected error: ${result.error}`);
  assert.equal(result.output.join("\n"), "frames 240");

  assert.match(
    Pulse.run('use graphics -> g\ng.clear("red")', { graphics: device }).error,
    /needs an open window/
  );
  assert.match(
    Pulse.run('use graphics -> g\ng.open("x", 10, 10)\ng.clear("notacolor")', { graphics: device }).error,
    /Unknown color/
  );
  assert.match(
    Pulse.run('use graphics -> g\noutput(g.key("jump"))').error,
    /Unknown key name/
  );
  assert.match(
    Pulse.run('use graphics -> g\ng.open("x", 0, 10)').error,
    /from 1 to 4096/
  );
});


test("the full Neon Breaker game runs its title screen in the preview", () => {
  require("../neon_breaker.js");
  const code = globalThis.PulseGameExample;
  assert.ok(code && code.length > 50000, "the generated game file is missing");
  const device = recordingDevice();
  const result = Pulse.run(code, { graphics: device });
  assert.equal(result.error, null, `unexpected error: ${result.error}`);
  const opened = device.calls.find((call) => call[0] === "open");
  assert.deepEqual(opened, ["open", "Neon Breaker", 960, 640]);
  const presents = device.calls.filter((call) => call[0] === "present").length;
  assert.equal(presents, 240);
  assert.ok(device.calls.length > 1000, "the title screen should draw many shapes");
});
