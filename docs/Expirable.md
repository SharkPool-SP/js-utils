# Expirable

Apply expiration dates to important data with support for synchronous & asynchronous value refreshing.

> **Note:** `Expirable` uses lazy expiration. Values are only reset when `get()` or `getAsync()` is called after expiration. No background timers are created.

## Getting Started

```js
new Expirable(<any>, <number>, <Options|undefined>)
```

Creates a new expirable value with the specified expiration time in milliseconds.

```js
const cache = new Expirable("Hello!", 5000); // will be 'null' after 5 seconds
```

With a custom reset callback:

```js
const cache = new Expirable("Hello!", 5000, {
  resetCallback: () => "Refreshed!",
});
// will be 'Refreshed!' after 5 seconds
```

## Options

### setResetsTimer

```js
setResetsTimer: <boolean>
```

If `true`, setting a new value using `set()` resets the expiration timer.

**Defaults to `false`.**

```js
const cache = new Expirable("Hello!", 5000, {
  setResetsTimer: true,
});

// wait 4 seconds...

cache.set("Updated!");

// Even after 1 second, cache is not expired yet.
```

### resetCallback

```js
resetCallback: <Function>
```

A function that returns a fallback value when the stored value expires.

The callback can be synchronous or asynchronous. Asynchronous callbacks should be used with `getAsync()`.

**Defaults to `() => null`.**

```js
const cache = new Expirable("Hello!", 5000, {
  resetCallback: () => "Refreshed!",
});
```

Asynchronous example:

```js
const cache = new Expirable(null, 5000, {
  resetCallback: async () => {
    const response = await fetch("/api/data");
    return response.json();
  },
});
```

## Methods

### get()

```js
cache.get();
```

Gets the stored value.

If the value has expired, the `resetCallback` is executed and its return value replaces the stored value.

The reset callback is only executed once per expiration period.

```js
const cache = new Expirable("Hello!", 5000);
console.log(cache.get()); // "Hello!"
```

> **Note:** This method is synchronous. If your `resetCallback` is asynchronous, use `getAsync()` instead.

---

### getAsync()

```js
await cache.getAsync();
```

Gets the stored value asynchronously.

If the value has expired, executes the `resetCallback` & waits for its result before returning the refreshed value.

Multiple simultaneous calls share the same refresh operation, preventing duplicate requests.

If the callback fails, the error is thrown & a subsequent call can retry the refresh.

```js
const cache = new Expirable(null, 5000, {
  resetCallback: async () => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return "Refreshed!";
  },
});

// wait 5 seconds...
console.log(await cache.getAsync()); // "Refreshed!"
```

---

### set()

```js
cache.set(<any>);
```

Sets the stored value.

If `setResetsTimer` is enabled, the expiration timer is restarted.

Setting a value also invalidates any pending asynchronous refresh, preventing outdated results from overwriting the new value.

```js
const cache = new Expirable("Hello", 5000);
cache.set("World!");
```

---

### setExpiration()

```js
cache.setExpiration(<number>);
```

Changes the expiration duration in milliseconds and restarts the expiration timer.

This also reactivates an expired instance.

```js
cache.setExpiration(10000);
```

---

### expired()

```js
cache.expired();
```

Returns whether the value has expired.

Returns `true` if the expiration deadline has passed or expiration has already been processed.

```js
if (cache.expired()) {
  console.log("Cache has expired!");
}
```

---

### remaining()

```js
cache.remaining();
```

Returns the remaining time before expiration in milliseconds.

Returns `0` if the expiration deadline has passed.

```js
console.log(cache.remaining());
```

## Examples

### Basic expiration

```js
const cache = new Expirable("Hello!", 5000);

console.log(cache.get()); // "Hello!"

await new Promise((resolve) => setTimeout(resolve, 6000));

console.log(cache.get()); // null
```

### Automatic value refreshing

```js
const cache = new Expirable(null, 5000, {
  resetCallback: async () => {
    const response = await fetch("/api/data");
    return response.json();
  },
});

const data = await cache.getAsync();
console.log(data);
```
