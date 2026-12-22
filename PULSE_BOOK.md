# The Pulse Book

**A complete guide for a person who has never written a program.**
For Pulse version 0.9.0. December 2026.

---

## How to read this book

This book starts at the very beginning. It assumes you know nothing about
programs. Every new word is explained before it is used.

Read the chapters in order. Do the small examples. Type them yourself. Change
them and see what happens. That is how people learn.

Every chapter has three kinds of text:

- **Words to know** — a short list of new words and what they mean.
- **Code** — a piece of a Pulse program in a grey box.
- **What you see** — the exact text the program prints.

You do not need to remember everything. Use the last part of the book,
"Quick reference", when you forget something.

---

# Part 1: What is all this?

## Chapter 1. What is a program?

A computer is a machine. It does nothing by itself. You must tell it what to do.

A **program** is a list of orders for the computer. The computer follows the
orders one by one, from the first to the last. Then it stops.

Here is a very small program:

```pulse
output("Hello!")
```

This program gives the computer one order: show the text `Hello!` on the
screen.

**Words to know**

- **Program** — a list of orders for a computer.
- **Order** — one instruction, such as "show this text".
- **Text** — letters, numbers and signs that a person reads.

## Chapter 2. What is Pulse?

**Pulse** is a language. People use languages to talk to computers. Pulse is one
of them. You write orders in Pulse, and the computer does them.

Pulse has a helper program called a **compiler**. You give the compiler a file
of Pulse orders. The compiler turns the file into a **program file** that the
computer can run.

```
your file  ->  Pulse compiler  ->  a program the computer can run
 (text)                              (a file with .exe on Windows)
```

**Words to know**

- **Language** — a set of words and rules to give orders.
- **Compiler** — a program that turns Pulse text into a runnable program.
- **Source file** — the file where you write your Pulse orders. Its name ends
  in `.pulse`.

You do not need to understand the compiler. You only need two ideas:

1. You write a `.pulse` file.
2. You ask Pulse to run that file.

## Chapter 3. Your first program

You need a place to type. That place is a **terminal** (also called a command
prompt). It is a window where you type words and press Enter.

First, check that Pulse is ready:

```console
pulse doctor
```

Pulse answers with a report. Look for `OK`. If you see `PROBLEM`, Pulse is not
installed well. Install it again.

Now make a new project folder:

```console
pulse new MyFirstProgram
```

This makes a folder named `MyFirstProgram`. Inside it is a file named
`main.pulse`. That file is your program.

Go into the folder and run the file:

```console
cd MyFirstProgram
pulse run main.pulse
```

You see this:

```text
Pulse build successful!
Executable: .../MyFirstProgram/main.exe
Generated C: .../MyFirstProgram/main.c

--- Running Pulse program ---
Hello, world!
Welcome to Pulse!
```

**Words to know**

- **Terminal** — a window where you type commands.
- **Command** — a word you type in the terminal, such as `pulse run`.
- **Folder** — a place that holds files.
- **Run** — start a program and let it do its work.

## Chapter 4. The four Pulse commands

Pulse understands four commands.

| Command | What it does |
|---|---|
| `pulse doctor` | Checks that Pulse and its tools are ready. |
| `pulse new NAME` | Makes a new project folder with a `main.pulse` file. |
| `pulse build FILE` | Turns the file into a program. |
| `pulse build FILE --run` | Builds the program, then runs it. |
| `pulse run FILE` | Turns the file into a program, then runs it. |

`pulse build` and `pulse run` understand some extra switches:

| Switch | What it does |
|---|---|
| `-o PATH` | Puts the program at a different place or name. |
| `--cc NAME` | Uses a chosen C compiler, for example `--cc clang`. |
| `--link LIB` | Links a native library. You can write it more than once. |
| `--show-vars` | Prints the program-wide variables when the program ends. |
| `--loose` | Allows some old forms of the language (see Chapter 59). |
| `--strict` | Rejects the old forms. This is the normal behaviour. |

`--show-vars` prints the top-level variables after the program ends. It helps
you see the final state of a small program.

```pulse
let score = 10
let name = "Ada"
loop i in range(2) { score += i }
```

```console
pulse build vars.pulse --show-vars
```

The program prints nothing itself, and then this list appears:

```text
--- Global variables ---
i = 1
name = Ada
score = 11
```

`i` is there because a loop variable belongs to the top level here.

Example:

```console
pulse build main.pulse -o test.exe
```

This makes a program named `test.exe`.

**Words to know**

- **Switch** (or **flag**) — an extra word after a command that changes what
  the command does.
- **Library** — code written by other people that your program can use.

## Chapter 5. How the computer reads your file

A Pulse file is read from top to bottom. The computer does the first order,
then the second, then the third.

```pulse
output("one")
output("two")
output("three")
```

What you see:

```text
one
two
three
```

### Lines

Each order stands on its own line:

```pulse
let age = 14
output(age)
```

You may also put two orders on one line, with a **semicolon** `;` between them:

```pulse
output("one"); output("two")
```

### Spaces

Spaces and empty lines do not change what the program does. Use them to make
the file easy to read.

These two programs do the same thing:

```pulse
output("hi")
```

```pulse
output(   "hi"   )
```

```text
hi
```

### Comments

A **comment** is a note for people. The computer ignores it. A comment starts
with `#` and lasts until the end of the line.

```pulse
# This line is only a note. The computer skips it.
output("done")   # This note is also skipped.
```

### Braces

Braces `{` and `}` group orders together. You will see them in Chapter 21.
The computer does not care about the indentation (the spaces at the left).
People use indentation so the file is easy to read.

**Words to know**

- **Semicolon** — the sign `;`.
- **Comment** — a note for people that the computer skips.

## Chapter 6. Names

A **name** is a word you choose. Use names for things you store.

Rules for a name:

- It starts with a letter (A–Z, a–z) or an underscore `_`.
- After the first letter, it can also have digits.
- It has no spaces.
- Upper case and lower case are different. `age` and `Age` are two different
  names.

Good names:

```pulse
let age = 14
let player_score = 100
let _secret = 1
```

Names that are not allowed:

```pulse-error
let 2fast = 1
```

```text
Pulse error: Unexpected character '2' at line 1, column 5.
```

### Words that are taken

Some words already have a job in Pulse. You cannot use them as your own names.
Here is the full list:

```text
func  return  true  false  none  in  contains  and  or  not  new
if  else  loop  break  skip  class  struct  union  volatile
let  const  stack  heap  use  error  enum  defer  yield
match  case  default  try  catch  finally
```

**Words to know**

- **Reserved word** — a word that already belongs to Pulse, so you cannot use
  it as a name.

## Chapter 7. What a value is

Everything your program works with is a **value**. A value is a piece of
information.

Some values:

```text
5            the number five
"hello"      the word hello
true         yes
false        no
none         nothing
```

Values come in kinds, called **types**. The type tells the computer what the
value is and what you can do with it.

**Words to know**

- **Value** — one piece of information.
- **Type** — the kind of a value.

---

# Part 2: Values and variables

## Chapter 8. Variables: boxes with names

A **variable** is a named box that holds one value.

Think of a box with a label. The label is the name. Inside the box is the
value.

You make a box like this:

```pulse
let age = 14
output(age)
```

What you see:

```text
14
```

`let` says "make a new box". `age` is the label. `=` says "put this value in
the box".

You can put a new value in the box later:

```pulse
let age = 14
age = 15
output(age)
```

What you see:

```text
15
```

The box keeps its name. Only the value inside changes.

**Words to know**

- **Variable** — a named box that holds a value.
- **Assign** — put a value into a variable. The sign is `=`.

### `let` and `const`

`let` makes a box that you can change.

`const` makes a box that you cannot change. It is short for "constant".

```pulse
const title = "Pulse"
output(title)
```

What you see:

```text
Pulse
```

If you try to change a `const` box, Pulse stops with an error when the program
runs:

```pulse-fail
const title = "Pulse"
title = "Other"
```

The program stops with this message:

```text
Runtime error: cannot change constant 'title'.
```

**Words to know**

- **Constant** — a value that cannot change.

### A box must be made first

You must make a box before you use it. Pulse will not make a box by chance.

```pulse-error
age = 14
output(age)
```

Pulse answers with a clear message:

```text
Pulse error: Cannot assign to undeclared variable 'age'. Declare it first with let or const.
```

### Names for the same box

You can put the value of one box into another box:

```pulse
let first = 10
let second = first
first = 99
output(first, second)
```

What you see:

```text
99 10
```

The second box got a copy of the value. Changing the first box does not change
the second box.

For lists and dictionaries this is not true: two names can point to the same
collection (see Chapter 17).

### Shorter ways to change a number

`+=` means "add and keep". There is a short form for every common operation:

| Write | Means |
|---|---|
| `x += 5` | `x = x + 5` |
| `x -= 5` | `x = x - 5` |
| `x *= 5` | `x = x * 5` |
| `x /= 5` | `x = x / 5` |
| `x //= 5` | `x = x // 5` |
| `x %= 5` | `x = x % 5` |
| `x **= 2` | `x = x ** 2` |
| `x &= 1` | `x = x & 1` |
| `x \|= 1` | `x = x \| 1` |
| `x ^= 1` | `x = x ^ 1` |

```pulse
let total = 10
total += 5
output(total)
total -= 3
output(total)
total *= 2
output(total)
total //= 4
output(total)
total **= 2
output(total)
```

What you see:

```text
15
12
24
6
36
```

### Two boxes at once

You can fill two boxes in one line:

```pulse
let a, b = (1, 2)
output(a, b)
```

What you see:

```text
1 2
```

One value is copied into both boxes:

```pulse
let x, y = 7
output(x, y)
```

What you see:

```text
7 7
```

With `let`, write the two values as a tuple in brackets. Without brackets,
Pulse gives an error:

```pulse-error
let a, b = 1, 2
```

```text
Pulse error: Expected an expression at line 1, column 13; found ','.
```

Without `let`, two values are allowed, and the names are created if they are
new:

```pulse
a, b = 1, 2
output(a, b)
```

What you see:

```text
1 2
```

This form also swaps two values:

```pulse
let first = 1
let second = 2
first, second = second, first
output(first, second)
```

What you see:

```text
2 1
```

## Chapter 9. Types you can write

Pulse usually works out the type for you. You can also write the type yourself:

```pulse
let:integer count = 3
let:string name = "Ada"
let:float price = 1.5
let:bool ready = true
output(count, name, price, ready)
```

What you see:

```text
3 Ada 1.5 true
```

The type comes after the colon `:`.

Here are all the simple types:

| Type | Holds |
|---|---|
| `integer` | A whole number. It can grow very large. |
| `int1`, `int2`, `int4`, `int8`, `int16`, `int32`, `int64` | Whole numbers with a fixed size. The number is a count of **bytes**. `int1` is 1 byte (8 bits). `int4` is 4 bytes (32 bits). |
| `float` | A number with a decimal point, such as `1.5`. |
| `bool` | `true` or `false`. |
| `string` | Text. |
| `none` | No value at all. |
| `list` | An ordered group of values. |
| `tuple` | A fixed group of values. |
| `dict` | A group of key–value pairs. |
| `mem` | An address in memory. |

**Words to know**

- **Integer** — a whole number, with no decimal point.
- **Byte** — a small unit of computer memory.
- **Bit** — the smallest unit: one yes/no.
- **Float** — a number with a decimal point.

### A fixed-size number has a limit

`integer` grows as much as memory allows:

```pulse
let big = 2 ** 100
output(big)
```

What you see:

```text
1267650600228229401496703205376
```

`int1` holds only 8 bits, so it stops at 127. This program builds, but it
stops when it runs, because 200 does not fit:

```pulse-fail
let:int1 small = 200
output(small)
```

```text
Runtime error: value does not fit int1.
```

**Words to know**

- **Overflow** — a number too big for its box.

### Optional values

Put a `?` after a type when the box may be empty (hold `none`):

```pulse
let:string? nickname = none
output(nickname)
```

What you see:

```text
none
```

### Groups with a type inside

A list can say what it holds:

```pulse
let:list(int4) marks = [10, 20]
output(marks.join(","))
```

What you see:

```text
10,20
```

A dictionary can say what its keys and values are:

```pulse
let:dict(string, int4) scores = {"Ada": 10}
output(scores["Ada"])
```

What you see:

```text
10
```

A list can also hold your own objects. Name the class inside the type:

```pulse
class Dog {
    let name = ""
}
let:list(Dog) pack = []
output(pack.length())
```

What you see:

```text
0
```

A loop over `pack` then knows each item is a `Dog`, so `item.name` works.

**Words to know**

- **Key** — the name you use to find a value in a dictionary.
- **Collection** — a value that holds many values (a list, tuple, dictionary or
  set).

## Chapter 10. Numbers and arithmetic

Pulse uses signs you already know, plus a few more.

| Sign | Meaning | Example | Result |
|---|---|---|---|
| `+` | add | `2 + 3` | `5` |
| `-` | subtract | `7 - 4` | `3` |
| `*` | multiply | `6 * 7` | `42` |
| `/` | divide (true division) | `10 / 4` | `2.5` |
| `//` | divide and round down | `7 // 2` | `3` |
| `%` | remainder | `7 % 3` | `1` |
| `**` | power | `2 ** 10` | `1024` |

Here is a program that shows each one:

```pulse
output(2 + 3)
output(7 - 4)
output(6 * 7)
output(10 / 4)
output(7 // 2)
output(7 % 3)
output(2 ** 10)
```

What you see:

```text
5
3
42
2.5
3
1
1024
```

`//` rounds **down**, not towards zero:

```pulse
output(-7 // 2)
output(-7 % 3)
```

What you see:

```text
-4
2
```

**Words to know**

- **Remainder** — what is left after a division. `7 % 3` is 1, because 7 is
  3 + 3 + 1.
- **Rounding down** — moving a number to the nearest smaller whole number.

### Two signs together

`**` is read from the right:

```pulse
output(2 ** 3 ** 2)
```

What you see:

```text
512
```

`2 ** 3 ** 2` means `2 ** (3 ** 2)`, and `3 ** 2` is 9.

You can use brackets to be sure of the order:

```pulse
output((2 + 3) * 4)
output(2 + 3 * 4)
```

What you see:

```text
20
14
```

Multiplication happens before addition. Brackets happen first.

### One sign is reserved

`@` is saved for a future matrix type. It gives an error today:

```pulse-error
let result = 1 @ 2
```

```text
Pulse error: The '@' matrix operator needs dedicated matrix types and is not implemented yet.
```

### Numbers and text together

A number and text are different types. Do not add them:

```pulse-fail
output("a" + 1)
```

The build succeeds, but the program stops when it runs:

```text
Runtime error: operator + requires a number.
```

To join a number to text, convert it first (Chapter 14), or use an f-string
(Chapter 12).

### Very big and very small numbers

`float` numbers print with up to 15 digits:

```pulse
output(1.0 / 3.0)
output(0.1 + 0.2)
output(100.0)
```

What you see:

```text
0.333333333333333
0.3
100
```

A whole float prints without a decimal point. `0.3` is the rounded form of
`0.30000000000000004`. Small rounding differences are normal in every language.

## Chapter 11. Yes and no: `bool`

A `bool` is a value that is only `true` (yes) or `false` (no).

```pulse
let is_ready = true
let is_finished = false
output(is_ready, is_finished)
```

What you see:

```text
true false
```

You can combine them:

```pulse
output(true and false)
output(true or false)
output(not true)
```

What you see:

```text
false
true
false
```

| Word | Meaning |
|---|---|
| `and` | True only when both sides are true. |
| `or` | True when at least one side is true. |
| `not` | Flips the value. |

`and` and `or` stop early:

- `false and X` is `false`. The computer does not look at `X`.
- `true or X` is `true`. The computer does not look at `X`.

**Words to know**

- **Short-circuit** — stop checking as soon as the answer is known.

## Chapter 12. Text: `string`

Text is inside quotes. You may use double quotes `"` or single quotes `'`.

```pulse
let name = "Ada"
let city = 'London'
output(name, city)
```

What you see:

```text
Ada London
```

**Words to know**

- **String** — another word for text.

### Special letters

Inside a string, a backslash `\` starts a special code:

| Code | Meaning |
|---|---|
| `\n` | Go to a new line. |
| `\t` | Tab. |
| `\\` | One backslash. |
| `\"` | A double quote inside double quotes. |
| `\'` | A single quote inside single quotes. |

```pulse
output("one\ntwo")
output("name:\tAda")
output("a\\b")
```

What you see:

```text
one
two
name:	Ada
a\b
```

### Joining text

Use `+` to join two pieces of text:

```pulse
let first = "Ada"
let last = "Lovelace"
output(first + " " + last)
```

What you see:

```text
Ada Lovelace
```

### F-strings

An **f-string** is text with a value inside it. Write `f` before the quote and
put the value in braces `{ }`.

```pulse
let name = "Leo"
let age = 14
output(f"Hello {name}")
output(f"Next year you are {age + 1}")
```

What you see:

```text
Hello Leo
Next year you are 15
```

To print real braces, write two of them:

```pulse
output(f"{{braces}} and {2 + 3}")
```

What you see:

```text
{braces} and 5
```

**Words to know**

- **F-string** — text that contains values inside braces.

### Length

`.length()` tells you how many characters are in the text:

```pulse
output("hello".length())
output("".length())
```

What you see:

```text
5
0
```

### More text tools

Text has many built-in tools, called **methods**. A method is a tool that
belongs to a value. You write a dot, the method name and brackets.

```pulse
output("pulse".upper())
output("PULSE".lower())
output("  hi  ".trim())
output("pulse".reverse())
output("ab".repeat(3))
output("hello world".capitalize())
```

What you see:

```text
PULSE
pulse
hi
eslup
ababab
Hello world
```

**Words to know**

- **Method** — a tool that belongs to a value. Write `value.method()`.

Here are more text methods. All of them are checked and work:

```pulse
output("a,b,c".split(",").length())
output("a,b,c".split(",")[1])
output("abc".replace("b", "X"))
output("pulse".starts_with("pu"), "pulse".ends_with("se"))
output("pulse".find("l"), "pulse".find("z"))
output("banana".count("a"), "banana".find_last("a"))
output(" one   two ".words().length())
```

What you see:

```text
3
b
aXc
true true
2 -1
3 5
2
```

`find` returns `-1` when the text is not there.

### Pad, check and change

```pulse
output("7".pad_left(3, "0"))
output("7".pad_right(3, "."))
output("12345".is_digit(), "abc".is_alpha())
output("a1".is_alnum(), "  ".is_space())
output("".is_empty())
output("42".to_integer(), "2.5".to_float())
output("Hello".code())
```

What you see:

```text
007
7..
true true
true true
true
42 2.5
72
```

| Method | Gives |
|---|---|
| `to_integer()` | The number inside the text. |
| `to_float()` | The decimal number inside the text. |
| `to_string()` | The text form of a value. |
| `code()` | The number code of one character. |
| `is_digit()` | True when every character is 0–9. |
| `is_alpha()` | True when every character is a letter. |
| `is_alnum()` | True when every character is a letter or a digit. |
| `is_space()` | True when every character is a space. |
| `is_empty()` | True when there is no text. |
| `pad_left(n, c)` | Pads on the left until the length is `n`. |
| `pad_right(n, c)` | Pads on the right until the length is `n`. |

### One character, and slices

Square brackets pick one character. Counting starts at **0**.

```pulse
let word = "Hello"
output(word[0], word[1], word[4])
output(word[-1])
```

What you see:

```text
H e o
o
```

`-1` means the last character, `-2` the one before it, and so on.

A **slice** takes a part of the text. Write `start:stop`. The `stop` position
is not included.

```pulse
let word = "Hello"
output(word[1:3])
output(word[:2])
output(word[3:])
output(word[::-1])
```

What you see:

```text
el
He
lo
olleH
```

`[::-1]` means "all of it, walking backwards".

**Words to know**

- **Index** — the position of an item. The first position is 0.
- **Slice** — a part of a list or a text.

## Chapter 13. `none`: no value

`none` means "nothing here".

```pulse
let result = none
output(result)
```

What you see:

```text
none
```

Use `none` when a function has nothing to give back, or when a box is not
filled yet.

## Chapter 14. Changing a value's type

Use `.convert("type")` to change a value from one type to another.

```pulse
output(123.convert("string"))
output("456".convert("integer"))
output("2.5".convert("float"))
output(7.convert("float"))
output("true".convert("bool"))
```

What you see:

```text
123
456
2.5
7
true
```

You can also use the shorter forms `to_integer()`, `to_float()` and
`to_string()`.

## Chapter 15. Showing things: `output`

`output(...)` prints values on the screen.

- With no values, it prints an empty line.
- With one value, it prints that value.
- With many values, it prints them on one line, with one space between them.
- Every call ends with a new line.

```pulse
output("a", 1, true)
output()
output("end")
```

What you see:

```text
a 1 true

end
```

### A warning about collections

When you print a list, a tuple, a dictionary or a set directly, Pulse shows a
short title, not the items:

```pulse
output([1, 2, 3])
output(("x", "y"))
output({"a": 1})
output(set{1, 2})
```

What you see:

```text
[collection: list, length=3]
[collection: tuple, length=2]
[collection: dict, length=1]
[collection: set, length=2]
```

To print the items, join them into text first:

```pulse
output([1, 2, 3].join(","))
output({"a": 1}.keys().join(","))
```

What you see:

```text
1,2,3
a
```

This is the normal way to show a collection in Pulse.

## Chapter 16. Reading from the user: `input`

`input()` reads one line that the user types.

```text
let name = input("Your name? ")
output("Hello " + name)
```

The words inside `input(...)` are a **prompt**: a message that asks the user to
type something. The text the user typed comes back as a string.

There are typed forms:

```text
let age = input.integer("Your age? ")
let height = input.float("Your height? ")
let ready = input.boolean("Are you ready? ")
```

`input.boolean()` accepts `true`/`false`, `yes`/`no`, or `1`/`0`.

If the user types letters where a number is needed, the program stops with a
runtime error.

These examples are marked as `text`, not `pulse`, because a program that waits
for a person cannot run by itself.

---

# Part 3: Collections

## Chapter 17. Lists

A **list** is an ordered group of values. Write it with square brackets and
commas.

```pulse
let colours = ["red", "green", "blue"]
output(colours.length())
output(colours[0], colours[1], colours[2])
output(colours[-1])
```

What you see:

```text
3
red green blue
blue
```

Counting starts at 0. `-1` is the last item.

**Words to know**

- **List** — an ordered group of values. You can add and remove items.

### Change an item

```pulse
let colours = ["red", "green"]
colours[0] = "black"
output(colours.join(","))
```

What you see:

```text
black,green
```

### Add and remove

```pulse
let items = [10]
items.append(20)
output(items.join(","))
items.insert(0, 5)
output(items.join(","))
items.extend([30, 40])
output(items.join(","))
output(items.pop(), items.length())
items.remove(20)
output(items.join(","))
items.clear()
output(items.is_empty(), items.length())
```

What you see:

```text
10,20
5,10,20
5,10,20,30,40
40 4
5,10,30
true 0
```

| Method | What it does |
|---|---|
| `append(value)` | Adds one value at the end. |
| `insert(index, value)` | Puts a value at a position. |
| `extend(other)` | Adds every item of another list. |
| `remove(value)` | Removes the first item equal to the value. |
| `pop()` | Removes and returns the last item. |
| `pop(index)` | Removes and returns the item at that position. |
| `clear()` | Removes every item. |
| `copy()` | Gives a new list with the same items. |

### Look inside

```pulse
let items = [10, 20, 30, 10]
output(items.find(20), items.find(99))
output(items.count(10))
output(items.first(), items.last())
output(items.is_empty())
output(items.sum(), items.min(), items.max())
```

What you see:

```text
1 -1
2
10 10
false
70 10 30
```

`find` gives the position, or `-1` when the value is not in the list.

### Sort and reorder

```pulse
let items = [3, 1, 2]
items.sort()
output(items.join(","))
items.reverse()
output(items.join(","))
output(items.sorted().join(","))
output(items.reversed().join(","))
output([3, 1, 3].unique().join(","))
```

What you see:

```text
1,2,3
3,2,1
1,2,3
1,2,3
3,1
```

Pairs sort like words in a dictionary: first item first, then the next.

```pulse
let rows = [[2, "b"], [1, "a"]]
rows.sort()
output(rows[0][1], rows[1][1])
```

What you see:

```text
a b
```

- `sort()` and `reverse()` change the list itself.
- `sorted()`, `reversed()` and `unique()` give back a **new** list and leave
  the old one alone.

### The copy trap

`let copy = items` copies only the name, not the list. Both names then point to
one list.

```pulse
let first = [1, 2]
let second = first
second.append(3)
output(first.length(), second.length())
```

What you see:

```text
3 3
```

Use `.copy()` when you want a real second list:

```pulse
let first = [1, 2]
let second = first.copy()
second.append(3)
output(first.length(), second.length())
```

What you see:

```text
2 3
```

**Words to know**

- **Reference** — a name that points to a collection. Two references can point
  to one collection.

## Chapter 18. Tuples

A **tuple** is like a list, but it never changes. Write it with round brackets.

```pulse
let point = (4, 9)
output(point[0], point[1])
output(point.length())
```

What you see:

```text
4 9
2
```

A function often gives back several values as a tuple:

```pulse
func position() {
    return 12, 24
}
let left, top = position()
output(left, top)
```

What you see:

```text
12 24
```

You cannot change a tuple. The program stops when it runs:

```pulse-fail
let point = (4, 9)
point[0] = 1
```

```text
Runtime error: tuples cannot be changed.
```

**Words to know**

- **Tuple** — a fixed group of values that cannot change.

## Chapter 19. Dictionaries

A **dictionary** holds pairs. Each pair has a **key** and a **value**. You use
the key to find the value, like a name in a phone book.

```pulse
let scores = {"Ada": 36, "Leo": 14}
output(scores["Ada"])
output(scores.length())
```

What you see:

```text
36
2
```

### Add and change

```pulse
let scores = {"Ada": 36}
scores["Leo"] = 14
scores["Ada"] = 37
output(scores["Ada"], scores["Leo"], scores.length())
```

What you see:

```text
37 14 2
```

A new key is added. An old key gets a new value.

### Ask and remove

```pulse
let scores = {"Ada": 36}
output(scores.has("Ada"), scores.has("Bob"))
output(scores.get("Ada"), scores.get("Bob", 0))
output(scores.keys().join(","), scores.values().join(","))
output(scores.items().length())
scores.remove("Ada")
output(scores.is_empty())
```

What you see:

```text
true false
36 0
Ada 36
1
true
```

`scores["Bob"]` on a missing key stops the program. Use `.get(key, default)`
when the key may be missing.

| Method | What it does |
|---|---|
| `keys()` | A list of the keys. |
| `values()` | A list of the values. |
| `items()` | A list of `(key, value)` tuples. |
| `get(key)` | The value, or an error if the key is missing. |
| `get(key, default)` | The value, or `default`. |
| `has(key)` | True when the key is there. |
| `pop(key)` | Removes the key and returns its value. |
| `remove(key)` | Removes the key. |
| `update(other)` | Copies every pair of another dictionary into this one. |
| `clear()` | Removes every pair. |
| `copy()` | A new dictionary with the same pairs. |
| `is_empty()` | True when there are no pairs. |
| `to_list()` | A list of `(key, value)` tuples. |

### Looping over a dictionary

A `loop` over a dictionary gives the **keys**:

```pulse
let ages = {"Ada": 36, "Leo": 14}
loop name in ages {
    output(f"{name} is {ages[name]}")
}
```

What you see:

```text
Ada is 36
Leo is 14
```

**Words to know**

- **Dictionary** — a group of key–value pairs.

## Chapter 20. Sets

A **set** is a group where every value appears only once. Write it with `set`
and braces.

```pulse
let colours = set{"red", "green", "red"}
output(colours.length())
output(colours contains "green")
```

What you see:

```text
2
true
```

The second `"red"` is ignored.

```pulse
let bag = set{1, 2, 3}
bag.add(9)
bag.remove(1)
output(bag.to_list().sorted().join(","))
output(set{1, 2, 3}.merge(set{3, 4}).to_list().sorted().join(","))
output(set{1, 2, 3}.intersection(set{2, 3, 4}).to_list().sorted().join(","))
output(set{1, 2, 3}.difference(set{3}).to_list().sorted().join(","))
output(set{1, 2}.is_subset(set{1, 2, 3}))
```

What you see:

```text
2,3,9
1,2,3,4
2,3
1,2
true
```

| Method | What it does |
|---|---|
| `add(value)` | Adds one value. |
| `remove(value)` | Removes one value. |
| `has(value)` | True when the value is in the set. |
| `merge(other)` | A set with the values of both. |
| `intersection(other)` | A set with the values in both. |
| `difference(other)` | A set with the values only in this one. |
| `is_subset(other)` | True when every value here is also in `other`. |
| `to_list()` | A list of the values. |
| `copy()` | A new set. |
| `clear()` | Removes every value. |
| `is_empty()` | True when there are no values. |

The union tool is named `merge`, because `union` is a reserved word.

The order of a set is not promised. Sort `to_list()` when the order matters.

**Words to know**

- **Set** — a group with no repeated values.

## Chapter 21. Membership: `contains`

`contains` asks "is this value inside that collection?".

```pulse
output([1, 2, 3] contains 2)
output([1, 2, 3] contains 9)
output("hello" contains "ell")
output({"a": 1} contains "a")
```

What you see:

```text
true
false
true
true
```

Do not write `in` for this test. `in` belongs to loops only.

## Chapter 22. Slices and steps

A slice takes part of a list, tuple or text. Write `start:stop:step`.

```pulse
let values = [10, 20, 30, 40, 50]
output(values[1:4])
output(values[:2].join(","))
output(values[3:].join(","))
output(values[::-1].join(","))
output(values[::2].join(","))
output("pulse"[1:4])
```

What you see:

```text
[collection: list, length=3]
10,20
40,50
50,40,30,20,10
10,30,50
uls
```

The first line is a list printed directly, so it shows the title form. Join it
to see the values.

Slicing a tuple gives a tuple. Slicing a text gives text.

**Words to know**

- **Step** — how far to move each time. A step of 2 takes every second item.

## Chapter 23. Building a list with one line

A **comprehension** builds a new list from an old one. It uses `loop ... in`
inside square brackets.

```pulse
let numbers = [1, 2, 3, 4, 5]
let doubled = [loop n in numbers {n * 2}]
output(doubled.join(","))
```

What you see:

```text
2,4,6,8,10
```

Add `if` after the braces to keep only some items:

```pulse
let numbers = [1, 2, 3, 4, 5, 6]
let even_squares = [loop n in numbers {n * n} if n % 2 == 0]
output(even_squares.join(","))
```

What you see:

```text
4,16,36
```

A comprehension has one loop, one expression and one optional filter. The
Python form `[x for x in items]` is not Pulse and gives an error.

```pulse-error
let doubled = [n * 2 for n in [1, 2]]
```

---

# Part 4: Making choices and repeating work

## Chapter 24. Doing something only if…

An `if` block runs only when a condition is true.

```pulse
let age = 20
if age >= 18 {
    output("adult")
}
output("done")
```

What you see:

```text
adult
done
```

If the condition is false, the block is skipped:

```pulse
let age = 10
if age >= 18 {
    output("adult")
}
output("done")
```

What you see:

```text
done
```

**Words to know**

- **Condition** — a yes/no question the program asks.
- **Block** — a group of orders inside braces.

### Else

`else` runs when the `if` was false:

```pulse
let age = 10
if age >= 18 {
    output("adult")
} else {
    output("child")
}
```

What you see:

```text
child
```

### Else if

Use `else if` to ask more questions, in order:

```pulse
let age = 14
if age >= 18 {
    output("adult")
} else if age >= 13 {
    output("teenager")
} else {
    output("child")
}
```

What you see:

```text
teenager
```

The computer stops at the first true question.

Write `else if`. The Python spelling `elif` is not Pulse:

```pulse-error
let age = 14
if age > 18 {
    output("adult")
} elif age > 12 {
    output("teen")
}
```

### What counts as true?

A condition must produce a `bool`. You can build it with comparison signs:

| Sign | Asks |
|---|---|
| `==` | Are they equal? |
| `!=` | Are they different? |
| `<` | Is the left smaller? |
| `<=` | Is the left smaller or equal? |
| `>` | Is the left larger? |
| `>=` | Is the left larger or equal? |

```pulse
output(5 == 5)
output(5 != 5)
output(3 < 4)
output(4 <= 4)
output(5 > 9)
output("a" < "b")
```

What you see:

```text
true
false
true
true
false
true
```

Text is compared letter by letter.

Two conditions can be joined:

```pulse
let age = 20
if age > 12 and age < 30 {
    output("young person")
}
if age < 12 or age > 19 {
    output("not a teenager")
}
if not (age == 20) {
    output("not twenty")
}
```

What you see:

```text
young person
not a teenager
```

`age` is 20, so `age < 12` is false, but `age > 19` is true. `not (age == 20)`
is false, so nothing is printed for it.

### Naming the result

Write `=> name` after the condition to keep the answer in a variable:

```pulse
let score = 70
if score >= 50 => passed {
    output("You passed")
} else {
    output("Try again")
}
output(passed)
```

What you see:

```text
You passed
true
```

The name is `false` when no `if` or `else if` question was true, even when
`else` runs.

**Words to know**

- **Comparison** — a question that compares two values.

## Chapter 25. Repeating work: `loop … in`

A `loop` repeats a block. The form `loop item in collection` visits every item.

```pulse
loop colour in ["red", "green", "blue"] {
    output(colour)
}
```

What you see:

```text
red
green
blue
```

`colour` is a new variable for each turn. It holds the current item.

A loop works on every collection, and on text:

```pulse
loop letter in "abc" {
    output(letter)
}
loop key in {"x": 1} {
    output(key)
}
loop value in set{7, 8} {
    output(value)
}
```

What you see:

```text
a
b
c
x
7
8
```

The order of a set is not promised, so `7 8` may appear in a different order on
your computer.

**Words to know**

- **Iterate** — visit each item of a collection, one by one.
- **Loop** — a block that repeats.

## Chapter 26. Repeating while a question is true

`loop while condition` repeats the block until the condition becomes false.

```pulse
let count = 0
loop while count < 3 {
    count += 1
    output(count)
}
```

What you see:

```text
1
2
3
```

Be careful: if the condition never becomes false, the program never stops.

```pulse
let count = 0
loop while true {
    count += 1
    if count == 3 { break }
}
output(count)
```

What you see:

```text
3
```

## Chapter 27. Stopping and skipping

`break` leaves the loop at once.
`skip` jumps to the next turn.

```pulse
loop i in range(6) {
    if i == 1 { skip }
    if i == 4 { break }
    output(i)
}
output("end")
```

What you see:

```text
0
2
3
end
```

The Python word `continue` is not Pulse:

```pulse-error
loop i in range(3) {
    continue
}
```

**Words to know**

- **Skip** — go to the next turn of the loop.

## Chapter 28. `range`: a line of numbers

`range(...)` makes a line of whole numbers.

```pulse
loop i in range(3) {
    output(i)
}
loop i in range(2, 5) {
    output(i)
}
loop i in range(0, 10, 3) {
    output(i)
}
loop i in range(3, 0, -1) {
    output(i)
}
```

What you see:

```text
0
1
2
2
3
4
0
3
6
9
3
2
1
```

- `range(stop)` counts from 0 up to, but not including, `stop`.
- `range(start, stop)` starts at `start`.
- `range(start, stop, step)` moves by `step`.

The stop value is never included. A step of 0 is an error, and a range can hold
at most 10,000,000 numbers.

**Words to know**

- **Step** — the amount added each turn.

## Chapter 29. Choosing between patterns: `match`

`match` looks at a value and runs the first pattern that fits.

```pulse
let code = 2
match code {
    case 1 { output("one") }
    case 2 { output("two") }
    default { output("many") }
}
```

What you see:

```text
two
```

`default` runs when no pattern fits.

### Patterns for collections

```pulse
let pair = [4, 9]
match pair {
    case [first, second] { output(first, second) }
    default { output("not a pair") }
}
let point = (2, 3)
match point {
    case (x, y) { output(x + y) }
}
let profile = {"name": "Ada", "age": 37}
match profile {
    case {"name": person, "age": years} { output(person, years) }
}
```

What you see:

```text
4 9
5
Ada 37
```

### A name as a pattern

A plain name matches any value and copies it into that name:

```pulse
let value = 99
match value {
    case n { output("got", n) }
}
```

What you see:

```text
got 99
```

### The wildcard `_`

`_` means "any value, I do not care".

```pulse
let value = 99
match value {
    case 1 { output("one") }
    case _ { output("something else") }
}
```

What you see:

```text
something else
```

### Patterns for your own types

A class or struct pattern uses the type name and the fields in order:

```pulse
struct Point {
    let x = 0
    let y = 0
}
let place = new Point(3, 8)
match place {
    case Point(x, y) { output("point", x, y) }
}
```

What you see:

```text
point 3 8
```

A tagged union pattern names the member and matches its value:

```pulse
union Outcome {
    let success = 0
    let failure = 0
}
let result = new Outcome("success", 200)
match result {
    case Outcome("success", code) { output("ok", code) }
    case Outcome("failure", code) { output("bad", code) }
}
```

What you see:

```text
ok 200
```

An enum member works as a pattern, written with a dot:

```pulse
enum Direction {
    north
    south
}
let way = Direction.south
match way {
    case Direction.north { output("up") }
    case Direction.south { output("down") }
    default { output("other") }
}
```

What you see:

```text
down
```

Match is still limited: there are no guards (`case x if ...`), no "or"
patterns, and no rest patterns.

---

# Part 5: Building your own tools

## Chapter 30. Functions

A **function** is a group of orders with a name. You write it once and use it
many times.

```pulse
func greet() {
    output("Hello!")
}

greet()
greet()
```

What you see:

```text
Hello!
Hello!
```

`func` starts the function. `greet` is its name. The braces hold its orders.
`greet()` calls it: it runs the block.

**Words to know**

- **Function** — a named group of orders you can run when you want.
- **Call** — run a function.

### Values in: parameters

A function can take values. The names in the brackets are **parameters**.

```pulse
func greet(name) {
    output("Hello " + name)
}

greet("Ada")
greet("Leo")
```

What you see:

```text
Hello Ada
Hello Leo
```

The values you write in the call are **arguments**.

**Words to know**

- **Parameter** — a name in the function header that receives a value.
- **Argument** — the value you give when you call the function.

### Values out: `return`

`return` gives a value back to the caller.

```pulse
func add(a, b) {
    return a + b
}

let answer = add(20, 22)
output(answer)
```

What you see:

```text
42
```

A bare `return` gives back `none`:

```pulse
func say_hi() {
    output("hi")
    return
}
output(say_hi())
```

What you see:

```text
hi
none
```

When a function call stands alone as a statement, Pulse prints its value if
the value is not `none`:

```pulse
func doubled(value) {
    return value * 2
}
doubled(21)
```

What you see:

```text
42
```

Many people find this surprising. Write `output(doubled(21))` when you want to
be clear.

### Default values

A parameter can have a default value. The caller may leave it out.

```pulse
func greet(name = "World", punctuation = "!") {
    return "Hello " + name + punctuation
}
output(greet())
output(greet("Pulse"))
output(greet("Pulse", "?"))
```

What you see:

```text
Hello World!
Hello Pulse!
Hello Pulse?
```

### Named arguments

Write the parameter name in the call to be clear, and to skip earlier ones:

```pulse
func greet(name = "World", punctuation = "!") {
    return "Hello " + name + punctuation
}
output(greet(punctuation = "?"))
output(greet(name = "Ada"))
```

What you see:

```text
Hello World?
Hello Ada!
```

Use spaces around the `=` in a named argument so it is easy to read.

### Many values: the variadic parameter

Write `...name` as the last parameter. It collects all extra arguments into a
list.

```pulse
func total(start, ...values) {
    let result = start
    loop value in values {
        result += value
    }
    return result
}
output(total(10))
output(total(10, 1, 2, 3))
```

What you see:

```text
10
16
```

**Words to know**

- **Variadic** — takes any number of arguments.

### Two or more answers

A function can return several values. They arrive as a tuple.

```pulse
func position() {
    return 12, 24
}
let left, top = position()
output(left, top)
```

What you see:

```text
12 24
```

### Small functions: lambdas

A **lambda** is a short function written in one line:

```pulse
let double = func(value) => value * 2
output(double(5))
```

What you see:

```text
10
```

A lambda can use values from around it. The value is copied inside when the
lambda is made.

```pulse
let multiplier = 3
let scale = func(value) => value * multiplier
output(scale(5))
```

What you see:

```text
15
```

**Words to know**

- **Lambda** — a small function without a name.
- **Closure** — a lambda that keeps values from where it was made.

## Chapter 31. A function that calls itself: recursion

A function may call itself. This is **recursion**. It needs a stopping case.

```pulse
func factorial(n) {
    if n <= 1 { return 1 }
    return n * factorial(n - 1)
}
output(factorial(5))
```

What you see:

```text
120
```

`factorial` keeps calling itself with a smaller number, until the number is 1.
Without the stopping case, the program would never finish.

**Words to know**

- **Recursion** — when a function calls itself.

## Chapter 32. Cleanup with `defer`

`defer { ... }` runs a block when the function finishes. It runs even when the
function returns early.

```pulse
func work() {
    defer { output("clean up") }
    output("doing work")
}
work()
```

What you see:

```text
doing work
clean up
```

Several `defer` blocks run in the opposite order:

```pulse
func work() {
    defer { output("first declared, runs last") }
    defer { output("second declared, runs first") }
    output("work")
}
work()
```

What you see:

```text
work
second declared, runs first
first declared, runs last
```

`defer` must stand directly in the function body. It cannot be inside an `if`
or a loop.

**Words to know**

- **Defer** — delay a block until the function ends.

## Chapter 33. Inside and outside: scope

A variable made inside a function belongs to that function. It is **local**.
The outside does not see it.

```pulse
let name = "outside"
func show() {
    let name = "inside"
    output(name)
}
show()
output(name)
```

What you see:

```text
inside
outside
```

A function can **read** a module-level variable:

```pulse
let factor = 10
func scaled(value) {
    return value * factor
}
output(scaled(3))
```

What you see:

```text
30
```

To **change** a module-level variable, the function must say so with
`func.globals`:

```pulse
let counter = 0
func bump() {
    func.globals = [counter]
    counter += 1
}
bump()
bump()
output(counter)
```

What you see:

```text
2
```

Without `func.globals`, Pulse gives an error.

**Words to know**

- **Scope** — the part of a program where a name can be seen.
- **Local** — made inside a function.
- **Global** — made at the top level of a file.

## Chapter 34. Classes: your own kind of thing

A **class** is a plan for an object. An **object** holds values and tools that
belong to it.

```pulse
class Player {
    let name = "unknown"
    let health = 100

    func damage(this, amount) {
        this.health = this.health - amount
        return this.health
    }
}

let player = new Player("Ada", 100)
output(player.name)
output(player.damage(25))
```

What you see:

```text
Ada
75
```

Read that slowly:

- `class Player { ... }` makes a plan named `Player`.
- `let name = "unknown"` is a **field**: a value each player has.
- `func damage(this, amount)` is a **method**: a tool each player has.
- `this` means "this object". `this.health` is this object's health.
- `new Player("Ada", 100)` makes one object from the plan. The values fill the
  fields in order.

A field can change in place with a short sign: `this.health -= amount` means
`this.health = this.health - amount`. `+=`, `-=`, `*=`, `/=` and the other
short forms all work on fields, list items and plain names.

**Words to know**

- **Class** — a plan for objects.
- **Object** (or **instance**) — one thing made from a class.
- **Field** — a value that belongs to an object.
- **Method** — a function that belongs to an object.
- **`this`** — the object itself, inside a method.

### Defaults and constants in a class

```pulse
class Player {
    let name = "unknown"
    let health = 100
    const team = "blue"
}
let player = new Player()
output(player.name, player.health, player.team)
```

What you see:

```text
unknown 100 blue
```

A `const` field cannot change after it is set.

### Methods without `this`: static methods

A method that does not take `this` belongs to the class, not to one object.
Call it with the class name:

```pulse
class Maths {
    func max_health() {
        return 100
    }
}
output(Maths.max_health())
```

What you see:

```text
100
```

**Words to know**

- **Static method** — a method called on the class, not on an object.

### Two objects are separate

```pulse
class Counter {
    let value = 0
    func add(this, amount) {
        this.value = this.value + amount
        return this.value
    }
}
let first = new Counter()
let second = new Counter()
output(first.add(5))
output(second.add(1))
output(first.value, second.value)
```

What you see:

```text
5
1
5 1
```

### What classes cannot do yet

There is no **inheritance**: a class cannot be built on top of another class.
There are no interfaces or traits.

## Chapter 35. Instance methods written as calls

You normally write `player.damage(10)`. Pulse also lets you call the method
with the object as the first argument:

```pulse
class Player {
    let health = 100
    func damage(this, amount) {
        this.health = this.health - amount
        return this.health
    }
}
let player = new Player()
output(player.damage(30))
output(Player.damage(player, 10))
```

What you see:

```text
70
60
```

Both lines do the same job.

## Chapter 36. `struct`: a small record

A **struct** is a simple group of named fields. It has no methods of its own in
the usual sense.

```pulse
struct Point {
    let x = 0
    let y = 0
}
let start = new Point(10, 20)
output(start.x, start.y)
```

What you see:

```text
10 20
```

A struct is stored as a normal Pulse value. It does not have the exact memory
layout of a C struct.

**Words to know**

- **Struct** — a record with named fields.
- **Record** — a group of named values.

## Chapter 37. `union`: one of several members

A **union** holds one active member at a time.

```pulse
union Number {
    let integer = 0
    let decimal = 0.0
}
let value = new Number("integer", 12)
output(value.integer)
value.decimal = 3.5
output(value.decimal)
```

What you see:

```text
12
3.5
```

The first argument of `new` chooses the active member. Assigning another member
makes that one active.

**Words to know**

- **Union** — a value that holds one of several named members.

## Chapter 38. `enum`: a list of fixed names

An **enum** gives names to whole numbers.

```pulse
enum Direction {
    north
    south
    east = 10
    west
}
output(Direction.north, Direction.south)
output(Direction.east, Direction.west)
```

What you see:

```text
0 1
10 11
```

Counting starts at 0. Writing `= 10` sets a new value, and the next names
continue from there.

**Words to know**

- **Enum** — a fixed set of names for whole numbers.

## Chapter 39. Operators on your own types

A class can describe what `+`, `-`, `*`, `/`, `//`, `%`, `**`, `==`, `!=`,
`<`, `<=`, `>` and `>=` mean for its objects. Write a method with the matching
name.

| Operator | Method name |
|---|---|
| `+` | `add` |
| `-` | `subtract` |
| `*` | `multiply` |
| `/` | `divide` |
| `//` | `floor_divide` |
| `%` | `modulo` |
| `**` | `power` |
| `==` | `equals` |
| `!=` | `not_equals` |
| `<` | `less_than` |
| `<=` | `less_equal` |
| `>` | `greater_than` |
| `>=` | `greater_equal` |

```pulse
class Vector {
    let x = 0

    func add(this, other) {
        return new Vector(this.x + other.x)
    }

    func equals(this, other) {
        return this.x == other.x
    }
}
let a = new Vector(7)
let b = new Vector(5)
let total = a + b
output(total.x)
output(a == new Vector(7))
output(a == b)
```

What you see:

```text
12
true
false
```

`+=` and the other compound assignments use the same methods.

**Words to know**

- **Operator overloading** — giving a new meaning to a sign for your own type.

## Chapter 40. Functions that work for many types

A **generic** function works for several types. Write the type name in angle
brackets and use it for a parameter.

```pulse
func identity<T>(value: T) {
    return value
}
output(identity("Pulse"))
output(identity(7))
```

What you see:

```text
Pulse
7
```

A **constraint** says what the type must be able to do:

```pulse
func twice<T: numeric>(value: T) {
    return value * 2
}
func same<T: comparable>(left: T, right: T) {
    return left == right
}
func first<T>(items: list(T)) {
    return items[0]
}
output(twice(21))
output(twice(1.5))
output(same("Pulse", "Pulse"))
output(first(["alpha", "beta"]))
```

What you see:

```text
42
3
true
alpha
```

`twice(1.5)` is `3.0`, and a whole float prints without a decimal point.

| Constraint | Allows |
|---|---|
| `numeric` | Whole and decimal numbers. |
| `integer` | Whole numbers only. |
| `comparable` | Values that can be compared. |

A wrong type gives an error:

```pulse-error
func twice<T: numeric>(value: T) {
    return value * 2
}
output(twice("text"))
```

Generics in Pulse are checked, but every value still carries its own type at
run time. There are no generic classes or structs.

**Words to know**

- **Generic** — written once, works with many types.
- **Constraint** — a rule about which types are allowed.

---

# Part 6: Streams of values

## Chapter 41. Iterators: taking one value at a time

`iter(...)` turns a collection into an **iterator**. An iterator gives one value
per call to `next(...)`.

```pulse
let it = iter(["first", "second"])
output(next(it))
output(next(it))
output(next(it, "no more"))
```

What you see:

```text
first
second
no more
```

The second argument of `next` is the value to give you when the iterator is
empty. Without it, an empty iterator stops the program with an error.

```pulse-fail
let it = iter([1])
output(next(it))
output(next(it))
```

```text
Runtime error: iterator is exhausted. Supply a default to next(iterator, default).
```

You can also use an iterator directly in a loop:

```pulse
loop number in iter(range(3)) {
    output(number)
}
```

What you see:

```text
0
1
2
```

**Words to know**

- **Iterator** — a value that gives you items one at a time.

## Chapter 42. Lazy pipelines

An iterator can be changed as it flows. `.filter(...)` keeps some values and
`.map(...)` changes each value.

Nothing happens until you ask for a value. This is called **lazy**.

```pulse
let stream = iter(range(6)).filter(func(value) => value % 2 == 0).map(func(value) => value * 3)
loop value in stream {
    output(value)
}
```

What you see:

```text
0
6
12
```

The steps are: keep the even numbers (`0, 2, 4`), then multiply each by 3.

Keep a chain on one line. Pulse reads one line at a time, so a line that starts
with `.map(` is a new statement and gives an error.

A list, dictionary or call may run over several lines. Put the items between
the brackets, and a comma at the end of the last item is fine:

```pulse
let sizes = [
    2,
    4,
]
output(sizes.length())
```

What you see:

```text
2
```

`.to_list()` turns a lazy pipeline into a real list when you need one:

```pulse
let kept = iter([1, 2, 3]).filter(func(n) => n > 1).to_list()
output(kept.join(","))
```

What you see:

```text
2,3
```

**Words to know**

- **Lazy** — work is done only when the result is needed.

## Chapter 43. Generators: making your own stream

A **generator** is a function that gives values one at a time, using `yield`.

```pulse
func doubled(limit) {
    loop number in range(limit) {
        yield number * 2
    }
}
let values = doubled(3)
output(next(values), next(values), next(values))
output(next(values, "done"))
```

What you see:

```text
0 2 4
done
```

A generator in Pulse has exactly one `loop` and one `yield` inside that loop.
It is not a general multi-step coroutine.

**Words to know**

- **Generator** — a function that produces values one at a time.
- **`yield`** — give one value, then continue on the next request.

## Chapter 44. A class that is its own iterator

A class may take part in `loop ... in`. It needs a method `next(this)`, and an
optional `iter(this)`.

```pulse
class Counter {
    let current = 0
    let stop = 0

    func iter(this) { return this }

    func next(this) {
        if this.current >= this.stop { return none }
        let result = this.current
        this.current = this.current + 1
        return result
    }
}

loop item in new Counter(2, 5) {
    output(item)
}
```

What you see:

```text
2
3
4
```

Returning `none` means "no more values". So such an iterator cannot give `none`
as ordinary data.

---

# Part 7: When something goes wrong

## Chapter 45. Raising an error

`error(...)` stops the program with a message.

```pulse-fail
error("Something went wrong")
```

```text
Pulse runtime error: Something went wrong
```

The program exits with code 1. Many runtime problems report errors the same way.

**Words to know**

- **Error** — a problem that stops the program.
- **Exit code** — a number a program gives back. 0 means "no problem".

## Chapter 46. Catching an error: `try` and `catch`

A `try` block runs some orders. If an error happens inside it, the `catch`
block runs instead of stopping the program.

```pulse
try {
    error("boom")
} catch problem {
    output("Caught:", problem.trim())
}
output("still running")
```

What you see:

```text
Caught: boom
still running
```

`problem` is a new variable holding the error text. For `error("boom")` the text
is exactly `boom`. An error raised by the language itself has more words, and
some of these end with a new line. `.trim()` keeps your output tidy either way.

Many built-in checks raise errors that `try` can catch, such as a wrong index:

```pulse
try {
    let values = [10]
    output(values[8])
} catch problem {
    output("That index does not exist")
}
```

What you see:

```text
That index does not exist
```

### `finally`: always run this

A `finally` block runs after the try/catch work, both when the try succeeded
and when it failed.

```pulse
try {
    output("try")
    error("boom")
} catch problem {
    output("catch")
} finally {
    output("finally")
}
```

What you see:

```text
try
catch
finally
```

There are no typed catches and no custom exception classes yet. One `catch`
takes every Pulse runtime error.

**Words to know**

- **Exception** — another word for an error that can be caught.

## Chapter 47. Reading the messages

Pulse tries to give clear messages. Here are real examples.

A name that does not exist:

```pulse-error
output(missing)
```

```text
Pulse error: Unknown variable 'missing'. Declare it with let or assign it first.
```

A function that does not exist:

```pulse-error
print("hi")
```

```text
Pulse error: Unknown function 'print'.
```

An old symbol form:

```pulse-error
let a = true && false
```

```text
Pulse error: The old form '&&' is not allowed. Write 'and' instead (line 1, column 14).
```

A missing brace:

```pulse-error
if true {
    output(1)
```

```text
Pulse error: Block is missing a closing '}'. (line 3, column 1; found 'EOF').
```

A colon where a brace is needed:

```pulse-error
if true: output(1)
```

```text
Pulse error: Expected '{' to start a block. (line 1, column 8; found ':').
```

A wrong tool name:

```pulse-error
output("abc".shout())
```

```text
Pulse error: Cannot determine the class of this object, and the method '.shout()' is not a supported built-in method.
```

A wrong number of arguments:

```pulse-error
output(math.sqrt())
```

```text
Pulse error: Invalid math function or argument count: 'math.sqrt'.
```

A wrong loop form:

```pulse-error
loop i 5 { }
```

```text
Pulse error: Iterable loops use 'loop item in iterable'; use range(...) for repetition. (line 1, column 8; found '5').
```

An old loop word:

```pulse-error
for i in range(3) { output(i) }
```

```text
Pulse error: Expected an expression at line 1, column 7; found 'in'.
```

Most messages give a line and a column. The line is the line number. The
column is the character position, counting from 1.

---

# Part 8: Files that work together

## Chapter 48. Using another file: modules

A big program can be split into files. A file used this way is called a
**module**.

Make two files in the same folder. The first is `helpers.pulse`:

```text
# helpers.pulse
let factor = 10

func double(value) {
    return value * 2
}
```

The second is `main.pulse`:

```text
# main.pulse
use helpers -> h

output(h.double(21))
output(h.factor)
```

Run `main.pulse`. What you see:

```text
42
10
```

`use helpers -> h` loads `helpers.pulse` and gives it the short name `h`. Then
`h.double(21)` calls its function, and `h.factor` reads its variable.

**Words to know**

- **Module** — a Pulse file that other files can use.
- **Alias** — a short name for a module, here `h`.

Rules:

- The module file must be in the same folder as the file that uses it.
- A module can use other modules.
- A circle (`a` uses `b`, and `b` uses `a`) gives an error.
- The module's top-level orders run before the orders of the file that uses it.
- Functions and variables of a module are reachable only through its alias, so
  two modules may use the same names.

## Chapter 49. Tool groups

Pulse has ready-made tools, grouped by subject. A group is written with a dot:
`math.sqrt(81)`.

Some groups always work, without any `use` line:

| Group | Subject |
|---|---|
| `math` | Numbers and arithmetic. |
| `time` | The clock and waiting. |
| `text` | Characters, hex, base64, web-safe text. |
| `json` | JSON text. |
| `path` | Paths and file names. |
| `file` | Reading, writing and checking files. |
| `directory` | Folders. |
| `net` | Network connections (HTTP). |
| `random` | Random values. |
| `init` | Runtime settings. |
| `memory` | Addresses and memory values. |

`use math -> m` is also allowed. Then `m.sqrt(81)` works too.

## Chapter 50. `math`: number tools

```pulse
output(math.sqrt(81))
output(math.floor(2.9), math.ceil(2.1))
output(math.abs(-4))
output(math.round(2.6), math.trunc(2.9), math.sign(-3))
output(math.pow(2, 10))
output(math.min(3, 7), math.max(3, 7))
output(math.clamp(15, 0, 10))
output(math.log2(8), math.log10(1000), math.exp(0))
output(math.pi() > 3.14, math.e() > 2.71)
output(math.hypot(3, 4), math.atan2(0, 1))
```

What you see:

```text
9
2 3
4
3 2 -1
1024
3 7
10
3 3 1
true true
5 0
```

| Tool | Gives |
|---|---|
| `sqrt(x)` | Square root. |
| `floor(x)` | Largest whole number below `x`. |
| `ceil(x)` | Smallest whole number above `x`. |
| `abs(x)` | Distance from zero (no sign). |
| `round(x)` | Nearest whole number. |
| `trunc(x)` | Drops the decimal part. |
| `sign(x)` | `1`, `-1` or `0`. |
| `pow(x, y)` | `x` to the power `y`. |
| `min(a, b)`, `max(a, b)` | Smaller or larger of two values. |
| `clamp(x, low, high)` | Keeps `x` between two limits. |
| `log(x)`, `log2(x)`, `log10(x)`, `exp(x)` | Logarithms and the exponential. |
| `sin`, `cos`, `tan`, `asin`, `acos`, `atan` | Trigonometry (radians). |
| `atan2(y, x)`, `hypot(a, b)` | Angle and distance helpers. |
| `pi()`, `e()` | The two famous constants. |

Number tools take numbers. Text gives an error.

## Chapter 51. `time`: the clock and waiting

```pulse
output(time.now() > 1600000000)
output(time.milliseconds() > 1600000000000)
let started = time.clock()
time.wait(0.01)
output(time.clock() >= started)
```

What you see:

```text
true
true
true
```

| Tool | Gives |
|---|---|
| `time.now()` | Seconds since 1 January 1970. |
| `time.milliseconds()` | Milliseconds since 1 January 1970. |
| `time.clock()` | Processor seconds used since the program started. |
| `time.wait(seconds)` | Waits. `time.wait()` alone waits one second. The largest wait is one day. |

Use `time.clock()` to measure how long work takes.

You can also import it, as you do with `math`: `use time -> t` makes `t.wait(1)`
work the same as `time.wait(1)`.

## Chapter 52. `text`: characters and codes

```pulse
output(text.code("A"))
output(text.character(66))
output(text.hex("Hi"))
output(text.from_hex("4869"))
output(text.base64_encode("Pulse"))
output(text.base64_decode("UHVsc2U="))
output(text.url_encode("a b&c"))
output(text.url_decode("a+b%26c"))
```

What you see:

```text
65
B
4869
Hi
UHVsc2U=
Pulse
a+b%26c
a b&c
```

| Tool | Gives |
|---|---|
| `code(text)` | The number of a character. |
| `character(number)` | The character for a number. |
| `hex(text)` | The hex digits of the text. |
| `from_hex(hex)` | The text for hex digits. |
| `base64_encode(text)` | Text turned into base64. |
| `base64_decode(text)` | Base64 turned back into text. |
| `url_encode(text)` | Text made safe for a web address. |
| `url_decode(text)` | The original text. |

**Words to know**

- **Hex** — a number system with 16 digits (`0–9` and `a–f`).
- **Base64** — a way to write any data using letters, digits and two signs.

## Chapter 53. `json`: text that computers share

**JSON** is a common way to write values as text. `json.encode` makes JSON
text. `json.decode` turns JSON text back into values.

```pulse
let data = {"name": "Ada", "age": 36}
let saved = json.encode(data)
output(saved)
output(json.decode(saved)["age"])
let list_text = json.encode([1, 2, 3])
output(list_text)
output(json.decode("[true, null]"))
```

What you see:

```text
{"name":"Ada","age":36}
36
[1,2,3]
[collection: list, length=2]
```

Lists become JSON arrays, dictionaries become JSON objects, and `none` becomes
`null`. A decode problem can be caught:

```pulse
try {
    json.decode("[1, 2")
} catch problem {
    output("Bad JSON")
}
```

What you see:

```text
Bad JSON
```

**Words to know**

- **JSON** — a text format for values, used by many programs and web sites.

## Chapter 54. `path`: names of files

```pulse
output(path.join("data", "notes.txt"))
output(path.name("data/notes.txt"))
output(path.stem("data/notes.txt"))
output(path.extension("data/notes.txt"))
output(path.directory("data/notes.txt"))
output(path.absolute("notes.txt").length() > 0)
output(path.separator())
```

What you see on Windows:

```text
data\notes.txt
notes.txt
notes
.txt
data
true
\
```

On Linux or macOS the separator is `/` instead of `\`.

| Tool | Gives |
|---|---|
| `join(a, b)` | Two parts joined with this computer's separator. |
| `name(path)` | The last part. |
| `stem(path)` | The last part without its extension. |
| `extension(path)` | The extension, with its dot. |
| `directory(path)` | The folder part. |
| `absolute(path)` | The full path. |
| `separator()` | This computer's path separator. |

**Words to know**

- **Path** — the address of a file or folder.
- **Extension** — the part after the dot, such as `.txt`.

## Chapter 55. `file`: reading and writing

```pulse
file.save("notes.txt", "Hello")
output(file.exists("notes.txt"))
output(file.size("notes.txt"))
output(file.load("notes.txt"))
file.add("notes.txt", " Pulse")
output(file.load("notes.txt"))
let info = file.info("notes.txt")
output(info["is_file"], info["is_directory"])
file.remove("notes.txt")
output(file.exists("notes.txt"))
```

What you see:

```text
true
5
Hello
Hello Pulse
true false
false
```

| Tool | What it does |
|---|---|
| `file.load(path)` | Reads the whole file as text. |
| `file.save(path, text)` | Writes text, replacing the file. |
| `file.add(path, text)` | Adds text to the end. |
| `file.exists(path)` | True when the file is there. |
| `file.size(path)` | Size in bytes. |
| `file.remove(path)` | Deletes the file. |
| `file.info(path)` | A dictionary of facts (see below). |

`file.info` gives these keys: `exists`, `size`, `is_file`, `is_directory` and
`modified` (seconds since 1970).

A missing file gives an empty dictionary, not an error:

```pulse
let info = file.info("no_such_file.txt")
output(info["exists"])
```

What you see:

```text
false
```

The old names `file.read`, `file.write` and `file.append` only work with
`--loose`.

## Chapter 56. `directory`: folders

```pulse
directory.create("saved")
output(file.exists("saved"))
file.save(path.join("saved", "a.txt"), "x")
let entries = directory.list("saved")
output(entries.length(), entries[0])
file.remove(path.join("saved", "a.txt"))
directory.remove("saved")
output(file.exists("saved"))
```

What you see:

```text
true
1 a.txt
false
```

| Tool | What it does |
|---|---|
| `directory.create(path)` | Makes a folder. |
| `directory.list(path)` | A list of the names inside. |
| `directory.remove(path)` | Deletes an empty folder. |

## Chapter 57. `net`: talking to a web server

`net.get(url)` reads a page over HTTP and gives the page text.

```text
let page = net.get("http://example.com/")
output(page.length())
```

A connection can also be opened by hand:

```text
let handle = net.connect("example.com", 80)
net.send(handle, "GET / HTTP/1.0\r\nHost: example.com\r\n\r\n")
let reply = net.receive(handle, 4096)
net.close(handle)
output(reply.length() > 0)
```

| Tool | What it does |
|---|---|
| `net.get(url)` | Reads a page. `http://` only. |
| `net.connect(host, port)` | Opens a connection and gives a handle. |
| `net.send(handle, text)` | Sends text; gives the number of bytes sent. |
| `net.receive(handle, limit)` | Reads up to `limit` bytes. Empty text means the other side closed. |
| `net.close(handle)` | Closes the connection. |

These examples need the internet, so they are shown as `text`. `https://` is not
supported yet, because it needs TLS encryption. On Windows, Pulse links the
network library for you.

**Words to know**

- **HTTP** — the simple language of web pages.
- **HTTPS** — HTTP with encryption. Not supported in Pulse yet.
- **Handle** — a value that names an open connection.

## Chapter 58. `random`: chance

```pulse
random.seed(42)
let dice = random.integer(1, 6)
output(dice >= 1 and dice <= 6)
let chance = random.float()
output(chance >= 0.0 and chance < 1.0)
let pick = random.pick(["red", "green"])
output(pick == "red" or pick == "green")
output(random.boolean() == true or random.boolean() == false)
let deck = [1, 2, 3]
random.shuffle(deck)
output(deck.length())
```

What you see:

```text
true
true
true
true
3
```

The results are different each run unless you set a seed. `random.seed(42)`
makes the same sequence again. This generator is for games and simulations,
not for passwords.

| Tool | Gives |
|---|---|
| `random.integer(min, max)` | A whole number between both bounds. |
| `random.float()` | A number from 0.0 up to, but not including, 1.0. |
| `random.float(min, max)` | A number in a range; the top is not included. |
| `random.pick(items)` | One item from a list, tuple, range or text. |
| `random.boolean()` | `true` or `false`. |
| `random.seed(value)` | Makes the sequence repeatable. |
| `random.shuffle(items)` | Shuffles a list in place. |

The old name `random.choice` only works with `--loose`.

## Chapter 59. `init`: runtime settings

```pulse
init.gc(true)
init.alloc(8 * 1024 * 1024)
init.alignment(16)
output("settings applied")
```

What you see:

```text
settings applied
```

| Tool | What it does |
|---|---|
| `init.gc(true)` | Allows automatic memory cleanup. This is the normal state. |
| `init.gc(false)` | Stops automatic cleanup. |
| `init.alloc(bytes)` | Sets the largest managed memory the program may use. |
| `init.alignment(bytes)` | Sets the memory alignment for new allocations. It must be a power of two. |

**Words to know**

- **Allocation** — a piece of memory given to a value.
- **Alignment** — the address boundary a value starts on.

---

# Part 9: Memory and low-level tools

## Chapter 60. Addresses: where a value lives

Every value sits somewhere in the computer's memory. An **address** says where.

Write `&` before a variable to get its address:

```pulse
let score = 10
let address = &score
output(memory.read(address))
```

What you see:

```text
10
```

`memory.read(address)` looks at the value at that address.

You can also write `*address` to read the value:

```pulse
let score = 10
let address = &score
output(*address)
```

What you see:

```text
10
```

An address has the type `mem`.

**Words to know**

- **Address** (or **pointer**) — a value that says where another value lives.
- **Dereference** — read the value at an address. Write `*address`.

## Chapter 61. The `memory` tools

```pulse
let score = 10
let address = &score
memory.write(address, 42)
output(score)
let other = 5
memory.copy(&other, address)
output(other)
memory.move(&other, address)
output(other)
```

What you see:

```text
42
42
42
```

| Tool | What it does |
|---|---|
| `memory.read(address)` | Gives the value at the address. |
| `memory.write(address, value)` | Puts a new value there. |
| `memory.copy(destination, source)` | Copies one value. |
| `memory.move(destination, source)` | Copies one value (same as copy for now). |
| `memory.free(address)` | Marks the memory as no longer used. |

`memory.copy` and `memory.move` copy one Pulse value. They are not byte-range
copies.

After `memory.free`, the address is no longer valid. Reading it is an error.

**Words to know**

- **Free** — tell the runtime that memory is no longer needed.

## Chapter 62. `stack` and `heap`: how long a value lives

Local variables live as long as their function runs. You may choose this
explicitly:

- `let stack name = value` — the value dies when the function returns.
- `let heap name = value` — the value may live longer, if an address to it
  escapes the function.

```pulse
func make() {
    let heap saved = 7
    return &saved
}
let address = make()
output(memory.read(address))
```

What you see:

```text
7
```

A `stack` variable dies with the function, so its address becomes invalid:

```pulse
try {
    let address = make_bad()
    output(memory.read(address))
} catch problem {
    output("that address is not valid any more")
}

func make_bad() {
    let stack gone = 1
    return &gone
}
```

What you see:

```text
that address is not valid any more
```

Pulse checks these addresses. A stale address gives a clear error instead of a
strange crash.

**Words to know**

- **Stack** — memory that lives only while a function runs.
- **Heap** — memory that can live longer.
- **Stale address** — an address whose value is gone.

## Chapter 63. Fixed-size arrays and pointer arithmetic

A fixed-size array has a type and an exact number of items:

```pulse
let:int32[4] samples = [10, 20, 30, 40]
output(samples[0], samples.length())
```

What you see:

```text
10 4
```

The count must match. Five items in a `[4]` array stops the program:

```pulse-fail
let:int32[4] samples = [1, 2, 3, 4, 5]
output(samples.length())
```

```text
Runtime error: fixed-size array int32[4] requires 4 item(s), but received 5.
```

An address to an item can move to the next item:

```pulse
let:int32[4] samples = [10, 20, 30, 40]
let first = &samples[0]
output(memory.read(first))
output(memory.read(first + 1))
memory.write(first + 2, 99)
output(samples[2])
```

What you see:

```text
10
20
99
```

`first + 1` means "the next item", not "the next byte". Reads and writes are
checked, so you cannot walk past the end of the array.

**Words to know**

- **Pointer arithmetic** — adding a number to an address to move along an array.
- **Bounds check** — a test that an index is inside the collection.

## Chapter 64. Bitwise operators

A number is stored as bits: zeros and ones. These operators work on bits. They
use 64-bit whole numbers.

| Sign | Meaning |
|---|---|
| `&` | Bit is 1 in both. |
| `\|` | Bit is 1 in either. |
| `^` | Bit is 1 in one, but not both. |
| `~` | Flips every bit. |
| `<<` | Move bits left. |
| `>>` | Move bits right. |

```pulse
let flags = 1 | 4
output(flags)
output(flags & 4)
output(flags ^ 1)
output(flags << 2)
output(~flags)
```

What you see:

```text
5
4
4
20
-6
```

**Words to know**

- **Bitwise** — working on the single bits of a number.

## Chapter 65. `volatile`: always read the real value

A `volatile` variable is always read and written fresh. The compiler may not
keep it in a fast place and reuse the old value.

```pulse
let volatile status = 0
status = 1
output(status)
```

What you see:

```text
1
```

This matters when something outside the program can change the value, such as a
second thread or a hardware register. Pulse does not yet map real hardware
registers.

**Words to know**

- **Volatile** — a value that may change without the program asking.

## Chapter 66. `comptime`: work done while compiling

`comptime(...)` calculates a constant while the program is built. The result is
put into the program.

```pulse
const answer = comptime(6 * 7)
output(answer)
```

What you see:

```text
42
```

`comptime` handles constant arithmetic, comparisons and logic. It cannot read
a variable or run your functions.

**Words to know**

- **Compile time** — the moment the compiler builds your program.
- **Run time** — the moment the program runs.

## Chapter 67. Talking to C

Pulse becomes C, so Pulse can include C. This steps outside the safe checks.

```pulse
c.include("stdio.h")
inline_c("puts(\"hello from C\");")
output("hello from Pulse")
```

What you see:

```text
hello from C
hello from Pulse
```

- `c.include("name.h")` adds a C header.
- `inline_c("code")` puts raw C statements in the program.

Assembly works the same way, and depends on the processor:

```pulse
inline_asm("nop")
output("after nop")
```

What you see:

```text
after nop
```

`nop` means "do nothing", so it prints nothing. Only the second line appears.

If a C library is needed, add it at build time:

```text
pulse build app.pulse --link SDL2 --link freetype
```

Inline C and assembly are not checked by Pulse. A mistake there can crash the
program.

**Words to know**

- **Inline** — written directly inside the program.
- **Assembly** — the lowest-level instructions of the processor.

---

# Part 10: Finishing up

## Chapter 68. Strict mode and `--loose`

Pulse is **strict** by default. Strict mode rejects some old forms, so every
Pulse program looks the same.

These forms are rejected:

| Not allowed | Write instead |
|---|---|
| `&&` | `and` |
| `\|\|` | `or` |
| `!` | `not` |
| `Player("Ada")` | `new Player("Ada")` |
| `random.choice(list)` | `random.pick(list)` |
| `file.read`, `file.write`, `file.append` | `file.load`, `file.save`, `file.add` |

Add `--loose` to `pulse build` or `pulse run` to allow them again:

```text
pulse run old_program.pulse --loose
```

Use `--loose` only for old code. New code should be strict.

## Chapter 69. Mistakes that everybody makes

| You wrote | The problem | The fix |
|---|---|---|
| `print("hi")` | There is no `print`. | `output("hi")` |
| `len(items)` | There is no `len`. | `items.length()` |
| `for i in ...` | The loop word is `loop`. | `loop i in ...` |
| `while x < 3` | A standalone `while` does not exist. | `loop while x < 3` |
| `elif` | The words are `else if`. | `else if` |
| `if x: ...` | Blocks use braces. | `if x { ... }` |
| `continue` | The word is `skip`. | `skip` |
| `raise` | The tool is `error`. | `error("text")` |
| `a = 1` before `let` | A name must be introduced. | `let a = 1` |
| `free(p)` | The tool group is `memory`. | `memory.free(p)` |
| `x in items` | Membership is `contains`. | `items contains x` |
| `\=` | Use `==` to compare. | `a == b` |
| `output([1, 2])` shows a title | Lists print a summary. | `output([1, 2].join(","))` |
| A chain split over lines | Pulse reads one line at a time. | Keep the chain on one line. |
| Changing a `const` | Constants cannot change. | Use `let`. |

A good habit when something fails: read the message from the **top** line first.
It often names the problem in plain words.

## Chapter 70. Program one: a temperature table

This program prints a small table and uses a function and a loop.

```pulse
func to_fahrenheit(celsius) {
    return celsius * 9 / 5 + 32
}

loop c in range(-10, 31, 10) {
    output(f"{c} C is {to_fahrenheit(c)} F")
}
```

What you see:

```text
-10 C is 14 F
0 C is 32 F
10 C is 50 F
20 C is 68 F
30 C is 86 F
```

`9 / 5` gives `1.8`, so the result is a float. Whole floats print without a
point.

## Chapter 71. Program two: a small calculator

This program uses a function with several branches and a dictionary of results.

```pulse
func calculate(left, sign, right) {
    if sign == "+" { return left + right }
    if sign == "-" { return left - right }
    if sign == "*" { return left * right }
    if sign == "/" {
        if right == 0 { return "cannot divide by zero" }
        return left / right
    }
    return "unknown sign"
}

let problems = ["2+3", "10-4", "6*7", "8/2", "1/0"]
loop problem in problems {
    let parts = problem.split(" ")
    output(problem)
}
output(calculate(2, "+", 3))
output(calculate(8, "/", 2))
output(calculate(1, "/", 0))
```

What you see:

```text
2+3
10-4
6*7
8/2
1/0
5
4
cannot divide by zero
```

The `split(" ")` line does nothing useful here; it shows that a function call
may be a statement on its own.

## Chapter 72. Program three: a small list of notes

This program keeps notes in a file and reads them back.

```pulse
file.save("notes.txt", "")

func add_note(text) {
    file.add("notes.txt", text + "\n")
}

add_note("buy milk")
add_note("learn Pulse")

let lines = file.load("notes.txt").trim().split("\n")
output(f"You have {lines.length()} notes")
loop line in lines {
    output("-", line)
}
file.remove("notes.txt")
```

What you see:

```text
You have 2 notes
- buy milk
- learn Pulse
```

## Chapter 73. How a real program is made

A simple way to work:

1. Write the smallest program that does one thing.
2. Run it. If it fails, read the message and fix the first problem.
3. Add one small piece. Run again.
4. When a piece is used twice, put it in a function.
5. When a file is long, move parts to a module.
6. Keep a copy of a version that works. Then change it.
7. Name things by what they mean, not by what they are: `total_price`, not
   `x`.
8. Add a comment only where the reason is not clear from the code.

## Chapter 74. Quick reference

### A program file

```text
# comment
let name = "value"
const fixed = 1
output(name)
```

### Declarations

| Write | Meaning |
|---|---|
| `let x = 5` | A variable you can change. |
| `const x = 5` | A value that cannot change. |
| `let:int4 x = 5` | A variable with a fixed type. |
| `let:string? x = none` | A value that may be empty. |
| `let:list(int4) xs = [1]` | A list of a fixed item type. |
| `let:dict(string, int4) d = {}` | A dictionary with typed keys and values. |
| `let:int32[4] a = [1, 2, 3, 4]` | A fixed-size array. |
| `let a, b = (1, 2)` | Two variables from one tuple. |
| `x, y = y, x` | Swap two values. |

### Values

| Write | Type |
|---|---|
| `42`, `-7`, `2 ** 100` | `integer` |
| `1.5`, `2.0` | `float` |
| `true`, `false` | `bool` |
| `"text"`, `'text'` | `string` |
| `none` | `none` |
| `[1, 2]` | `list` |
| `(1, 2)` | `tuple` |
| `{"a": 1}` | `dict` |
| `set{1, 2}` | set |
| `&x` | `mem` |

### Operators, most binding first

1. `**`
2. `*`, `/`, `//`, `%`
3. `+`, `-`
4. `<<`, `>>`
5. `&`
6. `^`
7. `\|`
8. comparisons: `==`, `!=`, `<`, `<=`, `>`, `>=`, `contains`
9. `not`
10. `and`
11. `or`

Use brackets when the order is not obvious.

### Statements

| Write | Does |
|---|---|
| `if c { } else if c { } else { }` | Chooses a block. |
| `if c => name { }` | Keeps the answer in `name`. |
| `loop x in items { }` | Repeats for each item. |
| `loop while c { }` | Repeats while true. |
| `range(a, b, step)` | A line of numbers. |
| `break` | Leaves the loop. |
| `skip` | Next turn. |
| `func name(a, b = 1) { }` | A function. |
| `return value` | Gives a value back. |
| `defer { }` | Runs at function end. |
| `match value { case p { } default { } }` | Chooses by pattern. |
| `try { } catch e { } finally { }` | Handles errors. |
| `error("text")` | Raises an error. |
| `use file -> name` | Uses another file. |

### The most used tools

| Need | Tool |
|---|---|
| Print | `output(...)` |
| Read a line | `input()`, `input.integer()`, `input.float()`, `input.boolean()` |
| Length | `.length()` |
| Text of a value | `.to_string()`, `.convert("string")` |
| Join a list | `list.join(",")` |
| Number in text | `.to_integer()`, `.to_float()` |
| Change type | `.convert("type")` |
| A square root | `math.sqrt(x)` |
| A random number | `random.integer(1, 6)` |
| Read a file | `file.load(name)` |
| Save a file | `file.save(name, text)` |
| A full path | `path.absolute(name)` |
| Pause | `time.wait(0.5)` |

## Chapter 75. Word list

- **Address** — a value that says where another value lives.
- **Alias** — a short name for a module.
- **Argument** — a value given to a function call.
- **Array** — a list with a fixed type and a fixed count.
- **Bit** — one zero or one one.
- **Block** — orders inside braces.
- **Boolean** (`bool`) — `true` or `false`.
- **Byte** — a group of 8 bits.
- **Call** — run a function.
- **Class** — a plan for objects.
- **Comment** — a note for people. Starts with `#`.
- **Compiler** — the program that turns Pulse text into a program.
- **Condition** — a yes/no question.
- **Constant** — a value that cannot change.
- **Constraint** — a rule about allowed types in a generic function.
- **Defer** — run a block when the function ends.
- **Dictionary** — a group of key–value pairs.
- **Enum** — a fixed set of names for whole numbers.
- **Error** — a problem that stops the program.
- **Expression** — a piece of code that produces a value.
- **Field** — a value inside an object.
- **Float** — a number with a decimal point.
- **Function** — a named group of orders.
- **Generator** — a function that gives values one at a time.
- **Generic** — a function that works with many types.
- **Global** — made at the top level of a file.
- **Heap** — memory that can outlive a function.
- **Index** — a position in a collection. The first is 0.
- **Integer** — a whole number.
- **Iterator** — a value that gives items one at a time.
- **JSON** — a text format for values.
- **Key** — the name used to find a value in a dictionary.
- **Lambda** — a small function without a name.
- **Lazy** — work done only when needed.
- **List** — an ordered group of values.
- **Local** — made inside a function.
- **Loop** — a block that repeats.
- **Method** — a tool that belongs to a value.
- **Module** — a Pulse file used by another file.
- **Object** — one thing made from a class.
- **Parameter** — a name in a function header.
- **Pointer** — another word for an address.
- **Program** — a list of orders for a computer.
- **Recursion** — a function that calls itself.
- **Return** — give a value back from a function.
- **Scope** — where a name can be seen.
- **Set** — a group with no repeated values.
- **Slice** — a part of a list or text.
- **Stack** — memory that follows a function's life.
- **Statement** — one complete order.
- **Static method** — a method called on the class, not an object.
- **String** — text.
- **Struct** — a record with named fields.
- **Terminal** — the window where you type commands.
- **Tuple** — a fixed group of values.
- **Type** — the kind of a value.
- **Union** — a value with one active named member.
- **Value** — one piece of information.
- **Variable** — a named box that holds a value.
- **Variadic** — takes any number of arguments.
- **Volatile** — a value that may change by itself.
- **Yield** — give one value from a generator.

## Chapter 76. What Pulse cannot do yet

Be honest with yourself about the edges of the language:

- No inheritance, interfaces or traits for classes.
- No generic classes or structs. No custom constraints beyond `numeric`,
  `integer` and `comparable`.
- No typed `catch` clauses and no custom error classes.
- Structs and unions are managed values, not C-compatible binary layouts.
- Pointers are checked Pulse addresses, not any operating-system address.
- `memory.copy` and `memory.move` copy one value, not a byte range.
- `volatile` does not map hardware registers.
- `comptime` is a constant calculator, not a full compile-time language.
- No threads, no `async`, no SIMD.
- The `@` operator is reserved for a future matrix type and gives an error.
- `https://` is not supported by `net.get`.
- No package manager and no formatter yet.
- Slices, sets and methods work on values, but there are no byte buffers.

When a program needs one of these, use inline C or a different language.

## Chapter 77. One Windows detail

A Pulse program is a normal Windows console program. If you double-click a
`.exe` file in File Explorer, Windows would close the window the moment the
program ends, and you would not see the output. Pulse notices this case and
waits for Enter before closing.

A program started from a terminal (`pulse run`, Command Prompt, PowerShell)
does not wait. It ends and gives the prompt back.

## Chapter 78. Where to go next

- `examples/` in the Pulse folder has working programs. Run them:
  `pulse run examples/core_features.pulse`.
- `LANGUAGE_REFERENCE.md` is the exact technical description.
- `BEGINNER_GUIDE.md` is a shorter course.
- `CHANGELOG.md` lists what changed in each version.

Now write a program for yourself. Start small. Run it often. Read the messages.
That is the whole method.

---

## Chapter 79. How this book was checked

Every example in this book was built with the real compiler and run. Each
`What you see` block is the true output of the program above it, on Windows
with GCC. Two kinds of block are checked in a different way:

- `pulse-error` blocks must fail to build, with the message shown.
- `pulse-fail` blocks must build, then stop when they run, with the message
  shown.

Output that depends on the machine (paths, folder listings, random values,
time) is shown as it appeared on the test machine, or reduced to a yes/no
answer.

## Chapter 80. Machine learning with the `ml` library

Pulse has a small machine-learning library. It is written in Pulse, and it
lives in `lib/ml.pulse`. Pulse looks for it in the `lib` folder beside your
program, and in the `lib` folder of the Pulse project.

One line loads it:

```pulse
use ml -> nn
```

A network is a dictionary, not a class. You make it once, then you train it in
place:

```pulse
use ml -> nn

let xs = [[0.0, 0.0], [0.0, 1.0], [1.0, 0.0], [1.0, 1.0]]
let ys = [[0.0], [1.0], [1.0], [0.0]]

let net = nn.sequential([nn.dense(2, 8), nn.relu(), nn.dense(8, 1), nn.sigmoid()])
net = nn.train(net, xs, ys, 1500, 0.5)

output(nn.predict(net, [1.0, 1.0])[0] < 0.5)
output(nn.layer_count(net))
```

What you see:

```text
true
4
```

The four examples are the XOR rule: the answer is 1 when the two inputs are
different. Nobody writes that rule into the program. The network finds it from
the examples.

| Tool | Gives |
|---|---|
| `nn.dense(inputs, outputs)` | One layer of weights and biases. |
| `nn.relu()`, `nn.sigmoid()`, `nn.tanh()` | Activation layers. |
| `nn.softmax()` | Scores turned into chances that add up to 1. |
| `nn.sequential(layers)` | A network trained with mean squared error. |
| `nn.classifier(layers)` | A network with softmax, trained with cross entropy. |
| `nn.train(net, xs, ys, epochs, rate)` | Trains the network on examples. |
| `nn.predict(net, x)` | One answer. |
| `nn.evaluate(net, xs, ys)` | The average loss. |

Text is the same shape of work. `nn.tokenizer(text)` makes a tokenizer that
holds one id for each character. `nn.language_model`, `nn.train_language_model`
and `nn.generate_sampled` learn a short text and write new text in the same
style.

Attention is the part that makes a transformer. Each character may look at the
characters before it, and the later ones stay hidden:

```pulse
use ml -> nn

let text = "the cat sat on the mat. the cat naps. "
let tok = nn.tokenizer(text)
let model = nn.transformer(nn.vocab_size(tok), 4, 8)
let before = nn.transformer_loss(model, tok, text)
model = nn.train_transformer(model, tok, text, 800, 0.2)
output(nn.transformer_loss(model, tok, text) < before)
output(math.round(nn.attention_view(model, nn.encode(tok, "the c")).sum() * 100) / 100)
```

What you see:

```text
true
1
```

The first line says that training made the model less wrong. The second line is
the attention row of the last character: it adds up to 1. `nn.attention_view`
shows which earlier characters that character used.

The library is for learning and for small models. It has one attention head,
three activation functions and short context. It has no graphics-processor use,
so it cannot train a large language model. A model with billions of weights
needs other tools.

The full demonstration is in `examples/ml_demo.pulse`. It learns XOR, sorts
points into three classes, writes text from a learned language model, and does
the same with a transformer.

### A full language model

The programs above learn, write and stop in one run. A full language model
does more. It learns from a real book, it saves its weights in a file, and a
second program writes text from that file later without training again.

`examples/lm_train.pulse` does the training. The important lines are these:

```pulse
let text = file.load("examples/data/time_machine.txt")
let tok = nn.tokenizer(text)
let model = nn.transformer(nn.vocab_size(tok), 20, 20)
model = nn.train_transformer(model, tok, text, 3000, 0.07)
nn.save_model(model, tok, "examples/data/time_machine_model.json")
```

The text is the first part of *The Time Machine* by H. G. Wells. It is in the
public domain. The model reads 20 letters and predicts the next one.

`nn.save_model(model, tok, where)` writes one JSON file. It holds the weights
and the tokenizer. `nn.load_model(where)` reads the file back and gives a list
of two values: the model, then the tokenizer.

```pulse
let saved = nn.load_model("examples/data/time_machine_model.json")
let model = saved[0]
let tok = saved[1]
output(nn.transformer_generate_sampled(model, tok, "The Time Traveller ", 160, 0.6))
```

Measured on a Windows laptop. The numbers move a little with each run:

| What | Value |
|---|---|
| Text | 8,975 letters |
| Vocabulary | 60 letters |
| Training | 3000 steps, 354 seconds |
| Loss | 3.817 at the start, 2.771 at the end |
| Saved file | 108 kilobytes |

The text it writes is rough. A model this small learns letters and short
groups of letters, not sentences. For clearer text, use a longer text, a wider
model and more steps. Each of those costs time: the training above runs about
8 steps a second.

`nn.train_transformer` takes a sixth value, `from_step`. It says how many
steps are already done, so a long run can go in parts:

```pulse
model = nn.train_transformer(model, tok, text, 100, 0.07, 900)
```

`examples/lm_write.pulse` writes text from the saved file. It takes under a
second, because it does not train.

Both programs read and write files, so the browser preview cannot run them.
Use the real compiler for these two.

| Tool | Gives |
|---|---|
| `nn.save_model(model, tok, where)` | A JSON file with the weights and the tokenizer. |
| `nn.load_model(where)` | A list of two values: the model, then the tokenizer. |
| `nn.transformer_info(model)` | The shape of the model: vocabulary, context, width, heads. |

**Words to know**

- **Model** — the numbers that a program learns from examples.
- **Layer** — one step of a network.
- **Loss** — a number that says how wrong the model is. Lower is better.
- **Attention** — a way for one part of the input to pick the parts that matter.
- **Transformer** — a network built on attention.

## Chapter 81. Graphics: a window with simple drawing tools

Pulse has a graphics group for pictures, games and apps. It is built into the
compiler, so no file is needed. One line gives it a short name:

```pulse
use graphics -> g
```

Open a window by giving its title, its width and its height in pixels:

```pulse
use graphics -> g

g.open("My picture", 400, 280)
g.clear("#102030")
g.circle(320, 60, 34, "gold")
g.rect(60, 140, 140, 100, "skyblue")
g.rect(60, 100, 140, 40, "red")
g.rect(115, 185, 34, 55, "brown")
g.text(60, 250, "My house", "white", 18)
g.show()
g.wait(1.0)
g.close()
```

What you see: a small window with a dark sky, a gold sun and a simple house.
The window stays for one second, then it closes.

A point is given by two numbers. `x` starts at 0 on the left and grows to the
right. `y` starts at 0 at the top and grows down.

| Tool | Draws |
|---|---|
| `g.clear(color)` | The whole window, in one color. |
| `g.rect(x, y, width, height, color)` | A filled rectangle. |
| `g.box(x, y, width, height, color)` | A rectangle with an outline and no fill. |
| `g.circle(x, y, radius, color)` | A filled circle. `x, y` is the centre. |
| `g.ring(x, y, radius, color)` | A circle with an outline and no fill. |
| `g.line(x1, y1, x2, y2, color)` | A line from one point to another. |
| `g.pixel(x, y, color)` | One dot. |
| `g.text(x, y, words, color)` | Words. An optional fifth value is the size, 18 by default. |

A color is a name like `"red"`, `"gold"` or `"navy"`, or a hex value like
`"#ff8800"`. The names match the colors used on web pages.

A picture is one frame. A game is many frames in a loop. `g.running()` is true
while the window is open. `g.show()` shows the frame, handles the keys and the
mouse, and waits for the next frame. The loop runs about 60 times a second.

```pulse
use graphics -> g

g.open("Bounce", 320, 240)
let x = 20
let dx = 3
loop while g.running() {
    x += dx
    if x > 300 or x < 20 {
        dx = 0 - dx
    }
    g.clear("navy")
    g.circle(x, 120, 20, "gold")
    g.show()
}
g.close()
```

| Tool | Gives |
|---|---|
| `g.open(title, width, height)` | Opens the window. |
| `g.close()` | Closes the window. |
| `g.running()` | True while the window is open and the user has not closed it. |
| `g.show()` | Shows the frame and handles keys and mouse. |
| `g.width()`, `g.height()` | The size of the drawing area. |
| `g.wait(seconds)` | Waits; the window still answers. |
| `g.key(name)` | True while a key is held: `"left"`, `"right"`, `"up"`, `"down"`, `"space"`, `"enter"`, `"escape"`, `"shift"`, `"a"` to `"z"`, `"0"` to `"9"`. |
| `g.mouse(button)` | True while a mouse button is held: `"left"`, `"right"` or `"middle"`. |
| `g.mouse_x()`, `g.mouse_y()` | Where the mouse is. |

`examples/graphics_demo.pulse` draws a picture. `examples/graphics_game.pulse`
is a small game: move a basket with the arrow keys and catch the gold star.
This is the heart of its loop:

```pulse
use graphics -> g
use time -> t

g.open("Catch the stars", 480, 360)
let basket_x = 200
let star_x = 120
let star_y = 0
let score = 0
let last = t.milliseconds()

loop while g.running() {
    let now = t.milliseconds()
    let dt = (now - last) / 1000.0
    if dt > 0.1 {
        dt = 0.1
    }
    last = now
    if g.key("left") {
        basket_x -= 340.0 * dt
    }
    if g.key("right") {
        basket_x += 340.0 * dt
    }
    star_y += 140.0 * dt
    g.clear("#0f1b2d")
    g.circle(star_x, star_y, 10, "gold")
    g.rect(basket_x, 320, 80, 16, "skyblue")
    g.text(12, 10, f"Score {score}", "white", 20)
    g.show()
}
g.close()
```

The loop reads real time with `t.milliseconds()`. `t.clock()` counts
processor seconds, so it is for timing work, not for timing a game.

The browser IDE on the Pulse site also runs `use graphics -> g`. It draws on
a canvas above the output. The page cannot wait for a person, so `g.key` and
`g.mouse` answer false there, and a loop stops after 240 frames. The real
compiler opens a live window.

The graphics group is small and flat. It draws shapes, lines, dots and text in
one window of pixels. It has no images, no sound, no 3D and no buttons: a
button is a rectangle and a piece of text, and `g.mouse` says when it was
clicked. On Windows the window needs nothing extra. On other systems the
graphics group stops with a clear message, and the browser IDE still draws.

### A complete game: Neon Breaker

`examples/neon_breaker.pulse` is a whole arcade game in about 2,100 lines of
Pulse. It has a title screen, a how-to-play page, ten hand-made brick levels,
four falling power-ups, combo scoring, particles and screen shake, a pause
menu, a final boss with moving shots, a victory screen, and a high score kept
in `neon_breaker_score.txt` between runs. It uses only the `graphics` group,
`time.milliseconds()` and `file`.

Run it with the real compiler:

```text
python pulse.py run examples/neon_breaker.pulse
```

The browser IDE has a "Neon Breaker (full game)" example so you can read the
code there. The preview cannot read keys, so it shows the title screen and
stops after 240 frames.

Use `time.milliseconds()` for the time between frames. It is real elapsed
time. `time.clock()` counts processor seconds, so it is for timing work, not
for timing a game.

*End of the Pulse Book.*

