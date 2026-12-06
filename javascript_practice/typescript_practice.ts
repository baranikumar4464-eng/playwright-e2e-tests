// 1.reverse string
let word = "I love automation";

function reverses(sentence: string): string {
  const word = sentence.split(" ");
  const reverse_word = word.reverse();
  return reverse_word.join(" ");
}
const results = reverses(word);
console.log(results);

const reversew = (sentence: string): string => sentence.split(" ").reverse().join(" ");
console.log(reversew(word));

//2. recursion

const recursionreverse = (sentence: string): string => (sentence === "" ? "" : recursionreverse(sentence.slice(1)) + sentence[0]);
console.log(recursionreverse(word));

// vowels
let word2 = "Playwright Testing";

function countvowels(s: string): number {
  let count = 0;
  for (let i of s.toLowerCase()) {
    if (i === "a" || i === "e" || i === "i" || i === "o" || i === "u") {
      count++;
    }
  }

  return count;
}
console.log(countvowels(word));
// or

function countvowels2(s: string): number {
  let count = 0;
  for (let j of word.toLowerCase()) {
    if ("aeiou".includes(j)) {
      count++;
    }
  }
  return count;
}
console.log(countvowels2(word));

//count each letters
let word3 = "Playwright Testing";

function countletters(s: string): Record<string, number> {
  let result: Record<string, number> = {};
  for (let char of s.toLowerCase()) {
    if (char === " ") {
      continue;
    }
    if (result[char]) {
      result[char]++;
    } else {
      result[char] = 1;
    }
  }
  return result;
}
console.log(countletters(word3));
