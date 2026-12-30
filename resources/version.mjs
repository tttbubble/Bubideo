import {readFileSync} from 'node:fs'

// 版本是产品字符串。中段的前导零需要保留，不能交给 SemVer 自动规范化。
export const version = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
if (!/^0\.(?:0[1-9]|[1-9]\d+)\.[1-9]\d*$/.test(version)) throw Error('VERSION 格式错误')

