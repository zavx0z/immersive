/**
Сопоставляет поле типового контракта с именем точки вставки.

@param name - Имя поля в типе слотов получателя.
@returns Пустую строку для поля default и исходное имя для остальных полей.
*/
export default function nameForField(name: string): string {
  return name === "default" ? "" : name
}
