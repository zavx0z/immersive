import {expect, test} from "bun:test"
import {readComment} from "../src/comments.ts"

test("комментарии изолируют примеры, теги и разные длины fences", () => {
  const first = readComment([`/**
 * Обзор.
 * @example
 * ~~~~ts
 * @property fake - Это текст примера.
 * ~~~
 * ~~~~
 * @property {string} [title=hello world] - Заголовок.
 * Продолжение.
 * @example Второй пример.
 */`, "/** Дополнительный обзор. */"])
  expect(first.comment.summary).toBe("Обзор.\nДополнительный обзор.")
  expect(first.comment.examples).toEqual(["~~~~ts\n@property fake - Это текст примера.\n~~~\n~~~~", "Второй пример."])
  expect(first.properties.get("title")).toEqual({description: "Заголовок.\nПродолжение.", defaultValue: "hello world"})
  expect(first.properties.has("fake")).toBe(false)
  const second = readComment(["/** Другой обзор.\n@example Независимый пример. */"])
  expect(second.comment.examples).toEqual(["Независимый пример."])
  expect(first.comment.examples).toHaveLength(2)
})
