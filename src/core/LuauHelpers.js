// Funções de apoio que alguns blocos usam. O gerador copia para o topo do script
// somente as que o projeto realmente chama. A ordem importa: dependências primeiro.
export const LUAU_HELPERS = [
  {
    names: ['cooldownReady'],
    code: `
local cooldowns = {}
local function cooldownReady(key, seconds)
  local now = os.clock()
  if cooldowns[key] and now - cooldowns[key] < seconds then
    return false
  end
  cooldowns[key] = now
  return true
end`,
  },
  {
    names: ['sendMessage', 'sendMessageToAll'],
    code: `
local function sendMessage(player, message)
  local gui = Instance.new("ScreenGui")
  local label = Instance.new("TextLabel")
  label.Size = UDim2.new(1, 0, 0, 60)
  label.TextScaled = true
  label.Text = tostring(message)
  label.Parent = gui
  gui.Parent = player:WaitForChild("PlayerGui")
  Debris:AddItem(gui, 4)
end

local function sendMessageToAll(message)
  for _, player in ipairs(Players:GetPlayers()) do
    task.spawn(sendMessage, player, message)
  end
end`,
  },
  {
    names: ['roles', 'getRole', 'setRole', 'isAdministrator', 'isModerator', 'addAdministrator', 'removeAdministrator', 'addModerator', 'removeModerator', 'hasPermission', 'setPermission'],
    code: `
-- Troque 0 pelo UserId de quem manda no jogo
local roles = { [0] = "Administrator" }
local permissions = {}
local function getRole(player) return roles[player.UserId] or "Player" end
local function setRole(player, role) roles[player.UserId] = role end
local function isAdministrator(player) return getRole(player) == "Administrator" end
local function isModerator(player) return getRole(player) == "Moderator" or isAdministrator(player) end
local function addAdministrator(userId) roles[userId] = "Administrator" end
local function removeAdministrator(userId) roles[userId] = nil end
local function addModerator(userId) roles[userId] = "Moderator" end
local function removeModerator(userId) roles[userId] = nil end
local function setPermission(player, permission)
  permissions[player.UserId] = permissions[player.UserId] or {}
  permissions[player.UserId][permission] = true
end
local function hasPermission(player, permission)
  local allowed = permissions[player.UserId]
  return isAdministrator(player) or (allowed ~= nil and allowed[permission] == true)
end`,
  },
  {
    names: ['banPlayer', 'unbanUser'],
    code: `
local function banPlayer(player)
  Players:BanAsync({
    UserIds = { player.UserId },
    Duration = -1,
    DisplayReason = "Você foi banido deste jogo.",
    PrivateReason = "Banido por script",
  })
end
local function unbanUser(userId)
  Players:UnbanAsync({ UserIds = { userId } })
end`,
  },
  {
    names: ['executeCommand'],
    code: `
local function executeCommand(command)
  local action, targetName = string.match(command, "^/(%w+)%s*(.*)$")
  local target = targetName and Players:FindFirstChild(targetName)
  if not target then return end
  if action == "kick" then
    target:Kick("Você foi removido do jogo.")
  elseif action == "ban" then
    banPlayer(target)
  end
end`,
  },
  {
    names: ['DataLoaded', 'DataSaved', 'createDefaultData', 'hasPlayerData', 'loadPlayerData', 'savePlayerData'],
    code: `
local playerDataStore = DataStoreService:GetDataStore("PlayerData")
local playerData = {}
local DataLoaded = Instance.new("BindableEvent")
local DataSaved = Instance.new("BindableEvent")
local function createDefaultData() return { coins = 0, level = 1 } end
local function hasPlayerData(player) return playerData[player.UserId] ~= nil end
local function loadPlayerData(player)
  local ok, result = pcall(function()
    return playerDataStore:GetAsync("player_" .. player.UserId)
  end)
  if not ok then
    -- Não usa dados padrão aqui: salvar depois apagaria o progresso real
    warn("Erro ao carregar:", result)
    return nil
  end
  playerData[player.UserId] = result or createDefaultData()
  DataLoaded:Fire(player)
  return playerData[player.UserId]
end
local function savePlayerData(player)
  local data = playerData[player.UserId]
  if not data then return end
  local ok, result = pcall(function()
    playerDataStore:SetAsync("player_" .. player.UserId, data)
  end)
  if ok then DataSaved:Fire(player) else warn("Erro ao salvar:", result) end
end`,
  },
];
