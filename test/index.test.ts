import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'pathe'
import { x } from 'tinyexec'
import { describe, expect, it } from 'vitest'
import { GET_STEAM_INSTALL_PATH_COMMAND, getGamePath, getSteamPathFromCmdOutput } from '../src'

const testDir = dirname(fileURLToPath(import.meta.url))

describe('test GET_STEAM_INSTALL_PATH_COMMAND', () => {
  // If not on my pc, it is expected to be failed.
  // it.skip(
  it(
    'should work. This test can be skipped if not on my(owner) pc',
    async () => {
      const [cmd, ...args] = GET_STEAM_INSTALL_PATH_COMMAND.split(' ')
      const res = await x(cmd, args)
      expect(res.stdout).toMatchInlineSnapshot(`
      "
      HKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\Valve\\Steam
          InstallPath    REG_SZ    G:\\steam

      "
    `)
    },
  )
})

describe('getSteamPathFromCmdOutput', () => {
  const output = String.raw`

HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam
    InstallPath    REG_SZ    G:\steam
    SteamPID    REG_DWORD    0x9f44
    TempAppCmdLine    REG_SZ
    ReLaunchCmdLine    REG_SZ
    ClientLauncherType    REG_DWORD    0x0
    Universe    REG_SZ    Public
    BetaName    REG_SZ
    Language    REG_SZ    schinese

HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam\Apps
HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam\NSIS

`
  it('should work', () => {
    expect(getSteamPathFromCmdOutput(output)).toMatchInlineSnapshot(`"G:\\steam"`)
  })

  it('should return undefined if no match', () => {
    expect(getSteamPathFromCmdOutput('')).toBeUndefined()
  })

  it('should return undefined if no value', () => {
    expect(getSteamPathFromCmdOutput(`InstallPath   REG_SZ`)).toBeUndefined()
  })
})

describe('getGamePath', () => {
  it('should work in sync', () => {
    expect(
      getGamePath(550, join(testDir, './mock/steam'), path => readFileSync(path, 'utf-8')),
    ).toMatchInlineSnapshot(`"test/mock/SteamLibrary/steamapps/common/Left 4 Dead 2"`)
  })

  it('should work in async', async () => {
    expect(
      await getGamePath(550, join(testDir, './mock/steam'), path => readFile(path, 'utf-8')),
    )
      .toMatchInlineSnapshot(`"test/mock/SteamLibrary/steamapps/common/Left 4 Dead 2"`)
  })
})
