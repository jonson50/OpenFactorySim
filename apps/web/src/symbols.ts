import { Component } from "@angular/core";
@Component({
  selector: "ofs-symbols",
  template: `<svg width="0" height="0" class="absolute" aria-hidden="true">
    <defs>
      <g id="box">
        <path fill="#f3b562" d="M0 10 18 1 36 10 18 19Z" />
        <path fill="#d78539" d="M0 10 18 19V39L0 30Z" />
        <path fill="#ac5927" d="M18 19 36 10V30L18 39Z" />
        <path fill="#ffe1a0" d="M7 6.5 11 4.5 29 13.5V21L25 23V15.5Z" />
      </g>
      <g id="base">
        <path fill="#a5b8c5" d="M6 45 47 25 94 48 53 69Z" />
        <path fill="#637f93" d="M6 45 53 69V77L6 53Z" />
        <path fill="#304960" d="M53 69 94 48V56L53 77Z" />
      </g>
      <symbol id="source" viewBox="0 0 100 80">
        <use href="#base" />
        <use href="#box" x="30" y="12" />
        <path
          fill="#0b9a7c"
          stroke="white"
          stroke-width="2"
          d="M55 39H73V30L93 46 73 62V53H55Z"
        />
      </symbol>
      <symbol id="queue" viewBox="0 0 100 80">
        <use href="#base" />
        <use href="#box" x="12" y="16" />
        <use href="#box" x="50" y="16" />
        <use href="#box" x="31" y="26" />
        <use href="#box" x="31" y="5" />
      </symbol>
      <symbol id="processor" viewBox="0 0 100 80">
        <use href="#base" />
        <path fill="#6284a2" d="M13 21 55 42V65L13 44Z" />
        <path fill="#30516c" d="M55 42 86 26V50L55 65Z" />
        <path fill="#c8dce9" d="M13 21 44 6 86 26 55 42Z" />
        <path fill="#183648" d="M20 31 44 43V58L20 46Z" />
        <path fill="#4bebbc" d="M62 43 79 35V42L62 50Z" />
        <path
          stroke="#405c77"
          stroke-width="4"
          d="m31 21 14-7m-6 11 14-7m-6 11 14-7"
        />
        <path stroke="#ed9144" stroke-width="5" d="M74 20V8" />
      </symbol>
      <symbol id="sink" viewBox="0 0 100 80">
        <path fill="#25495a" d="M8 32 48 14 92 33 51 54Z" />
        <path fill="#26998b" d="M8 32 51 54V76L11 55Z" />
        <path fill="#106960" d="M51 54 92 33 88 56 51 76Z" />
        <path
          fill="#55cda4"
          stroke="white"
          stroke-width="2"
          d="M42 3H58V23H69L50 42 31 23H42Z"
        />
      </symbol>
    </defs>
  </svg>`,
})
export class Symbols {}
