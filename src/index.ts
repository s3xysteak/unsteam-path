import * as vdf from '@node-steam/vdf'
import { dirname, join } from 'pathe'
import { isPromise } from './utils/fnclip'

/**
 * Run it in a windows environment to get the steam install path
 *
 * Can only run with CMD.EXE which is the default shell for windows/executer
 *
 * ## example
 * ```js
 * import { x } from 'tinyexec'
 *
 * const [cmd, ...args] = GET_STEAM_INSTALL_PATH_COMMAND.split(' ')
 * const { stdout } = await x(cmd, args)
 * ```
 */
export const GET_STEAM_INSTALL_PATH_COMMAND
  = String.raw`reg query HKLM\SOFTWARE\WOW6432Node\Valve\Steam /v InstallPath`

/**
 * ## example
 * ```js
 * import { x } from 'tinyexec'
 * import fs from 'node:fs'
 *
 * const [cmd, ...args] = GET_STEAM_INSTALL_PATH_COMMAND.split(' ')
 * // execute the command
 * const { stdout: steamPath } = await x(cmd, args)
 * getGamePath(550, getSteamPathFromCmdOutput(steamPath), fs.readFileSync)
 * ```
 */
export function getGamePath(
  id: number | string,
  steamPath: string,
  fsReadToString: (fsPath: string) => string,
): string
export function getGamePath(
  id: number | string,
  steamPath: string,
  fsReadToString: (fsPath: string) => Promise<string>,
): Promise<string>
export function getGamePath(
  id: number | string,
  steamPath: string,
  fsReadToString: (fsPath: string) => string | Promise<string>,
) {
  const libraryContent = fsReadToString(findLibraryfolders(steamPath))
  if (isPromise(libraryContent)) {
    return libraryContent
      .then(parseLibraryfolders)
      .then(list => findManifest(id, list))
      .then((manifestPath) => {
        if (!manifestPath)
          return

        return (fsReadToString(manifestPath) as Promise<string>)
          .then(parseManifest)
          .then(getInstallDirFromManifest)
          .then(installDir => join(dirname(manifestPath), 'common', installDir))
      },
      )
  }

  const libraries = parseLibraryfolders(libraryContent)
  const manifestPath = findManifest(id, libraries)

  if (!manifestPath)
    return
  const manifest = parseManifest(fsReadToString(manifestPath) as string)
  const installDir = getInstallDirFromManifest(manifest)
  return join(dirname(manifestPath), 'common', installDir)
}

export function getSteamPathFromCmdOutput(raw: string) {
  return raw
    .split(/\r?\n/)
    .find(line => line.includes('InstallPath'))
    ?.trim()
    .split(/\s+/)[2]
}

export function findLibraryfolders(steamPath: string) {
  return join(steamPath, 'steamapps/libraryfolders.vdf')
}

export function parseLibraryfolders(content: string) {
  return vdf.parse(content) as SteamLibraryList
}

export function findManifest(id: string | number, list: SteamLibraryList) {
  const library = Object.values(list.libraryfolders).find(({ apps }) => Object.keys(apps).includes(id.toString()))
  if (!library)
    return

  return join(library.path, 'steamapps', `appmanifest_${id}.acf`)
}

export function parseManifest(content: string) {
  return vdf.parse(content) as AppManifest
}

export function getInstallDirFromManifest(manifest: AppManifest) {
  return manifest.AppState.installdir
}

// steam path, 'steamapps/libraryfolders.vdf'
export interface SteamLibraryList {
  libraryfolders: Record<string, SteamLibrary>
}

export interface SteamLibrary {
  path: string
  label: string
  contentid: number
  totalsize: number
  update_clean_bytes_tally: number
  time_last_update_verified: number
  /** key is game id */
  apps: Record<string, number>
}

// steamapps/appmanifest_{id}.acf
export interface AppManifest {
  AppState: AppState
}
export interface AppState {
  appid: string
  universe: string
  LauncherPath: string
  name: string
  StateFlags: string
  installdir: string
  LastUpdated: string
  LastPlayed: string
  SizeOnDisk: string
  StagingSize: string
  buildid: string
  LastOwner: string
  DownloadType: string
  UpdateResult: string
  BytesToDownload: string
  BytesDownloaded: string
  BytesToStage: string
  BytesStaged: string
  TargetBuildID: string
  AutoUpdateBehavior: string
  AllowOtherDownloadsWhileRunning: string
  ScheduledAutoUpdate: string

  InstalledDepots?: Record<string, {
    manifest: string
    size: string
  }>

  SharedDepots?: Record<string, string>

  UserConfig?: {
    language: string
    BetaKey: string
  }

  MountedConfig?: {
    language: string
    BetaKey: string
  }
}
