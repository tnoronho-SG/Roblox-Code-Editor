-- Plugin do CodeGator: recebe os scripts feitos com blocos e coloca no jogo aberto.
-- Instalação: veja "Enviar para o Studio" no README.
local PROJECT = "" -- projeto do Firebase: preenchido por scripts/build.js

local RunService = game:GetService("RunService")
if RunService:IsRunning() then
	return -- durante o Play o plugin não faz nada
end

local ChangeHistoryService = game:GetService("ChangeHistoryService")
local HttpService = game:GetService("HttpService")
local ScriptEditorService = game:GetService("ScriptEditorService")
local Selection = game:GetService("Selection")

local KEY = "CodeGatorKey" -- de qual projeto do editor o script veio
local MARK = "CodeGatorMark" -- como o texto ficou no último envio
local LETTERS = "[^A-HJKMNP-Z2-9]" -- o que não existe em um código
local FAST, SLOW = 8, 40 -- segundos entre as buscas; devagar quando não chega nada há um tempo
local QUIET = 5 * 60
local FRESH = 15 * 60 * 1000 -- ao ligar, só aproveita um script enviado há pouco tempo

local TEXTS = {
	pt = {
		setup = "Este plugin ainda não sabe onde fica o CodeGator. Baixe o plugin de novo pelo site.",
		connecting = "Procurando...",
		wrong = "Não achei esse código. Confira se digitou igual ao do site.",
		send = "Ligar",
		check = "Buscar agora",
		leave = "Usar outro código",
		offline = "Não consegui falar com o CodeGator.\n\nA internet está funcionando? Se o Studio pediu permissão, clique em Permitir.",
		code = "No CodeGator, clique em Enviar para o Studio. Digite aqui o código que aparecer lá:",
		ready = "Ligado! Este Studio recebe os scripts de %s.\n\nClique em Enviar para o Studio, no CodeGator.",
		choose = "Chegou o script \"%s\".\n\nEle precisa ficar dentro de um objeto. Clique no objeto, na janela Explorer, e depois no botão.",
		chosen = "Colocar em: %s",
		nothing = "Escolha um objeto primeiro",
		created = "Pronto! O script \"%s\" está em:\n%s",
		updated = "Pronto! Atualizei o script \"%s\" em:\n%s",
		kept = "\n\nVocê tinha mudado o script aqui no Studio. Guardei a sua versão, desligada, com o nome \"%s\".",
		copy = "Pôr também em: %s",
		open = "Local do script \"%s\"",
		auto = "Automático: %s",
		ask = "eu pergunto o objeto",
		inside = "Dentro de: %s",
		insideNone = "Dentro de um objeto (clique nele no Explorador)",
		many = "%d lugares",
		nextSend = "Clique em Enviar para o Studio, no CodeGator, para colocar aqui.",
		moves = "No próximo envio, o script vai para este lugar.",
		sleeps = "Atenção: neste lugar o script não roda sozinho.",
		parent = "Atenção: este script usa script.Parent. O melhor lugar é dentro de um objeto.",
		failed = "Não consegui colocar o script.\n\nSe o Studio pediu permissão para o plugin criar scripts, clique em Permitir e envie de novo.",
		old = " (antigo)",
	},
	en = {
		setup = "This plugin does not know where CodeGator is yet. Download the plugin again from the site.",
		connecting = "Looking...",
		wrong = "I could not find that code. Check that it is the same as on the site.",
		send = "Connect",
		check = "Check now",
		leave = "Use another code",
		offline = "I could not reach CodeGator.\n\nIs the internet working? If Studio asked for permission, click Allow.",
		code = "In CodeGator, click Send to Studio. Type here the code you see there:",
		ready = "Connected! This Studio gets the scripts from %s.\n\nClick Send to Studio, in CodeGator.",
		choose = "The script \"%s\" has arrived.\n\nIt needs to go inside an object. Click the object, in the Explorer window, and then the button.",
		chosen = "Put it in: %s",
		nothing = "Choose an object first",
		created = "Done! The script \"%s\" is in:\n%s",
		updated = "Done! I updated the script \"%s\" in:\n%s",
		kept = "\n\nYou had changed the script here in Studio. I kept your version, turned off, with the name \"%s\".",
		copy = "Also put it in: %s",
		open = "Place of the script \"%s\"",
		auto = "Automatic: %s",
		ask = "I will ask for the object",
		inside = "Inside: %s",
		insideNone = "Inside an object (click it in the Explorer)",
		many = "%d places",
		nextSend = "Click Send to Studio, in CodeGator, to put it here.",
		moves = "The next time you send it, the script goes to this place.",
		sleeps = "Careful: in this place the script does not run by itself.",
		parent = "Careful: this script uses script.Parent. The best place is inside an object.",
		failed = "I could not place the script.\n\nIf Studio asked for permission for the plugin to create scripts, click Allow and send it again.",
		old = " (old)",
	},
}

local language = "pt"
local function t(name)
	return TEXTS[language][name]
end

---------- Janela ----------

local toolbar = plugin:CreateToolbar("CodeGator")
local openButton = toolbar:CreateButton("CodeGator", "Receber scripts do CodeGator", "")
openButton.ClickableWhenViewportHidden = true

local widget = plugin:CreateDockWidgetPluginGui("CodeGator", DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Right, false, false, 300, 380, 240, 300))
widget.Name = "CodeGator"
widget.Title = "CodeGator"
widget.ZIndexBehavior = Enum.ZIndexBehavior.Sibling

local NAVY = Color3.fromRGB(28, 32, 66)
local YELLOW = Color3.fromRGB(255, 196, 61)
local WHITE = Color3.fromRGB(255, 255, 255)

local page = Instance.new("ScrollingFrame")
page.Size = UDim2.fromScale(1, 1)
page.BackgroundColor3 = NAVY
page.BorderSizePixel = 0
page.ScrollBarThickness = 6
page.CanvasSize = UDim2.new()
page.AutomaticCanvasSize = Enum.AutomaticSize.Y
page.Parent = widget

local padding = Instance.new("UIPadding")
padding.PaddingTop = UDim.new(0, 16)
padding.PaddingBottom = UDim.new(0, 16)
padding.PaddingLeft = UDim.new(0, 16)
padding.PaddingRight = UDim.new(0, 16)
padding.Parent = page

local layout = Instance.new("UIListLayout")
layout.Padding = UDim.new(0, 12)
layout.SortOrder = Enum.SortOrder.LayoutOrder
layout.Parent = page

local function addText(className, order, size, color)
	local item = Instance.new(className)
	item.LayoutOrder = order
	item.Size = UDim2.new(1, 0, 0, 0)
	item.AutomaticSize = Enum.AutomaticSize.Y
	item.BackgroundTransparency = 1
	item.Font = Enum.Font.GothamMedium
	item.TextSize = size
	item.TextColor3 = color
	item.TextWrapped = true
	item.TextXAlignment = Enum.TextXAlignment.Left
	item.Text = ""
	item.Parent = page
	return item
end

local function round(item)
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 8)
	corner.Parent = item
end

local message = addText("TextLabel", 1, 16, WHITE)
local FIELD = Color3.fromRGB(46, 52, 98)
local codeBox = addText("TextBox", 2, 32, YELLOW)
codeBox.AutomaticSize = Enum.AutomaticSize.None
codeBox.Size = UDim2.new(1, 0, 0, 56)
codeBox.Font = Enum.Font.Code
codeBox.TextXAlignment = Enum.TextXAlignment.Center
codeBox.TextWrapped = false
codeBox.ClearTextOnFocus = false
codeBox.PlaceholderText = "ABCD 2345"
codeBox.BackgroundTransparency = 0
codeBox.BackgroundColor3 = FIELD
round(codeBox)
codeBox.Visible = false

local action = addText("TextButton", 3, 16, NAVY)
action.AutomaticSize = Enum.AutomaticSize.None
action.Size = UDim2.new(1, 0, 0, 44)
action.TextXAlignment = Enum.TextXAlignment.Center
action.TextTruncate = Enum.TextTruncate.AtEnd
action.TextWrapped = false
action.BackgroundTransparency = 0
action.BackgroundColor3 = YELLOW
action.Visible = false
round(action)

local SOFT = Color3.fromRGB(190, 198, 230)

-- Botão de escolha: usado no campo de local e em cada opção da lista.
local function addChoice(order)
	local item = addText("TextButton", order, 14, WHITE)
	item.AutomaticSize = Enum.AutomaticSize.None
	item.Size = UDim2.new(1, 0, 0, 34)
	item.BackgroundTransparency = 0
	item.BackgroundColor3 = FIELD
	item.TextWrapped = false
	item.TextTruncate = Enum.TextTruncate.AtEnd
	item.Visible = false
	round(item)
	local inside = Instance.new("UIPadding")
	inside.PaddingLeft = UDim.new(0, 10)
	inside.PaddingRight = UDim.new(0, 10)
	inside.Parent = item
	return item
end

local placeLabel = addText("TextLabel", 4, 14, WHITE)
placeLabel.Visible = false
local placeButton = addChoice(5)
local placeHint = addText("TextLabel", 30, 13, SOFT)
placeHint.Visible = false

local checkButton = addChoice(40)
checkButton.TextXAlignment = Enum.TextXAlignment.Center
local leaveButton = addChoice(41)
leaveButton.TextXAlignment = Enum.TextXAlignment.Center

---------- Conversa com o banco ----------

local code = nil -- fica só na memória: quem usar o Studio depois digita o seu
local view = { kind = "code" }
local waiting = nil -- script que espera a pessoa escolher o objeto
local lastScript = nil -- último colocado, para pôr também em outro objeto
local lastSent = nil
local lastNews = os.clock()

-- O Firestore manda cada valor com o tipo: { stringValue = "oi" }.
local function plain(value)
	if value.mapValue then
		local result = {}
		for name, item in pairs(value.mapValue.fields or {}) do
			result[name] = plain(item)
		end
		return result
	end
	if value.booleanValue ~= nil then
		return value.booleanValue
	end
	return value.stringValue
end

-- Lê os campos pedidos do documento deste código. Devolve os dados e a resposta (404: código não existe).
local function read(asked, fields)
	local url = "https://firestore.googleapis.com/v1/projects/" .. PROJECT .. "/databases/(default)/documents/studio/" .. asked .. "?mask.fieldPaths=" .. table.concat(fields, "&mask.fieldPaths=")
	local ok, response = pcall(function()
		return HttpService:RequestAsync({ Url = url, Method = "GET" })
	end)
	if not ok then
		return nil, 0
	end
	if not response.Success then
		return nil, response.StatusCode
	end
	local readable, data = pcall(function()
		return plain({ mapValue = HttpService:JSONDecode(response.Body) })
	end)
	return if readable then data else nil, response.StatusCode
end

---------- Onde colocar ----------

local PLACES = { "Workspace", "ReplicatedFirst", "ReplicatedStorage", "ServerScriptService", "ServerStorage", "StarterGui", "StarterPack", "StarterPlayer" }

local function findSent(key)
	local found = {}
	for _, name in ipairs(PLACES) do
		for _, item in ipairs(game:GetService(name):GetDescendants()) do
			if item:IsA("LuaSourceContainer") and item:GetAttribute(KEY) == key then
				table.insert(found, item)
			end
		end
	end
	return found
end

-- Objeto selecionado que pode receber o script. Com um script selecionado, vale o objeto onde ele está.
local function chosenObject()
	local item = Selection:Get()[1]
	if item and item:IsA("LuaSourceContainer") then
		item = item.Parent
	end
	if not item or item == game or not item:IsDescendantOf(game) then
		return nil
	end
	if item.Parent == game and item ~= workspace then
		return nil
	end
	return item
end

local function mark(text)
	local sum = 5381
	for index = 1, #text do
		sum = (sum * 33 + string.byte(text, index)) % 4294967296
	end
	return tostring(sum)
end

local function remember(item, key)
	item:SetAttribute(KEY, key)
	item:SetAttribute(MARK, mark(ScriptEditorService:GetEditorSource(item)))
end

local function create(data, parent)
	local item = Instance.new(data.kind)
	item.Name = data.name
	item.Source = data.source
	item.Parent = parent
	remember(item, data.key)
	return item
end

-- Devolve o script atualizado e, se a pessoa tinha mexido nele, o nome da versão guardada.
local function update(item, data)
	local changed = item:GetAttribute(MARK) ~= mark(ScriptEditorService:GetEditorSource(item))
	if changed or item.ClassName ~= data.kind then
		local parent = item.Parent
		local keptName = nil
		if changed then
			item.Name = item.Name .. t("old")
			item.Enabled = false
			item:SetAttribute(KEY, nil)
			item:SetAttribute(MARK, nil)
			keptName = item.Name
		else
			item.Parent = nil
		end
		return create(data, parent), keptName
	end
	item.Name = data.name
	ScriptEditorService:UpdateSourceAsync(item, function()
		return data.source
	end)
	remember(item, data.key)
	return item, nil
end

-- Faz a mudança como um passo só do Ctrl+Z. Se der erro no meio, desfaz tudo.
local function record(work)
	local recording = ChangeHistoryService:TryBeginRecording("CodeGator")
	local ok, problem = pcall(work)
	if recording then
		local operation = if ok then Enum.FinishRecordingOperation.Commit else Enum.FinishRecordingOperation.Cancel
		ChangeHistoryService:FinishRecording(recording, operation)
	end
	if not ok then
		warn("CodeGator: " .. tostring(problem))
	end
	return ok
end

---------- Local escolhido ----------

local open = nil -- script aberto no CodeGator
local choices = {} -- de cada script: { id = pasta } ou { object = objeto }; sem escolha, é automático
local listOpen = false
local nowIn = {} -- onde o script aberto já está no jogo
local nowKey = nil

local starterPlayer = game:GetService("StarterPlayer")
-- sleeps: tipo de script que não roda sozinho nessa pasta.
local FOLDERS = {
	{ id = "ServerScriptService", sleeps = "LocalScript" },
	{ id = "StarterPlayerScripts", within = starterPlayer, sleeps = "Script" },
	{ id = "StarterCharacterScripts", within = starterPlayer },
	{ id = "StarterGui", sleeps = "Script" },
	{ id = "StarterPack" },
	{ id = "Workspace", sleeps = "LocalScript" },
	{ id = "ReplicatedFirst", sleeps = "Script" },
	{ id = "ReplicatedStorage", sleeps = "both" },
	{ id = "ServerStorage", sleeps = "both" },
}

local function folderOf(id)
	for _, folder in ipairs(FOLDERS) do
		if folder.id == id then
			return folder
		end
	end
	return nil
end

-- Objeto do jogo onde a pessoa quer o script, ou nil no automático.
local function chosenPlace(key)
	local choice = choices[key]
	if not choice then
		return nil
	end
	if choice.object then
		if choice.object:IsDescendantOf(game) then
			return choice.object
		end
		choices[key] = nil -- o objeto foi apagado
		return nil
	end
	local folder = folderOf(choice.id)
	if folder.within then
		return folder.within:FindFirstChildOfClass(choice.id)
	end
	return game:GetService(choice.id)
end

local function lookForOpen()
	nowKey = if open then open.key else nil
	nowIn = if open then findSent(open.key) else {}
end

local function automaticText()
	if #nowIn > 1 then
		return string.format(t("many"), #nowIn)
	elseif nowIn[1] and nowIn[1].Parent then
		return nowIn[1].Parent.Name
	elseif open.needsParent then
		return t("ask")
	end
	return if open.kind == "LocalScript" then "StarterPlayerScripts" else "ServerScriptService"
end

---------- Tela ----------

local options = { { button = addChoice(10), kind = "auto" }, { button = addChoice(11), kind = "object" } }
for index, folder in ipairs(FOLDERS) do
	table.insert(options, { button = addChoice(11 + index), kind = "folder", id = folder.id })
end

local function drawPlace(paired)
	local visible = paired and open ~= nil
	placeLabel.Visible = visible
	placeButton.Visible = visible
	placeHint.Visible = false
	if not visible then
		for _, option in ipairs(options) do
			option.button.Visible = false
		end
		return
	end
	if nowKey ~= open.key then
		lookForOpen()
	end
	local target = chosenPlace(open.key)
	local choice = choices[open.key]
	local automatic = string.format(t("auto"), automaticText())
	placeLabel.Text = string.format(t("open"), open.name)
	placeButton.Text = (if listOpen then "▲  " else "▼  ")
		.. (if not choice then automatic elseif choice.object then string.format(t("inside"), choice.object.Name) else choice.id)

	local object = chosenObject()
	for _, option in ipairs(options) do
		option.button.Visible = listOpen
		local active = false
		if option.kind == "auto" then
			option.button.Text = automatic
			active = choice == nil
		elseif option.kind == "object" then
			option.button.Text = if object then string.format(t("inside"), object.Name) else t("insideNone")
			option.button.TextColor3 = if object then WHITE else SOFT
			active = choice ~= nil and choice.object ~= nil and choice.object == object
		else
			option.button.Text = option.id
			active = choice ~= nil and choice.id == option.id
		end
		option.button.BackgroundColor3 = if active then Color3.fromRGB(22, 92, 196) else FIELD
	end

	if choice and not listOpen then
		local folder = if choice.id then folderOf(choice.id) else nil
		local hint = nil
		if folder and (folder.sleeps == "both" or folder.sleeps == open.kind) then
			hint = t("sleeps")
		elseif folder and open.needsParent then
			hint = t("parent")
		elseif #nowIn == 0 then
			hint = t("nextSend")
		elseif #nowIn == 1 and nowIn[1].Parent ~= target then
			hint = t("moves")
		end
		placeHint.Visible = hint ~= nil
		placeHint.Text = hint or ""
	end
end

local function draw()
	codeBox.Visible = code == nil and view.kind ~= "setup"
	action.Visible = codeBox.Visible
	action.Text = t("send")
	checkButton.Visible = code ~= nil
	checkButton.Text = t("check")
	leaveButton.Visible = code ~= nil
	leaveButton.Text = t("leave")
	if view.kind == "ready" then
		message.Text = string.format(t("ready"), view.name)
	elseif view.kind == "text" then
		message.Text = view.text
	else
		message.Text = t(view.kind)
	end

	drawPlace(waiting ~= nil or view.kind == "ready" or view.kind == "text" or view.kind == "failed")

	local object = chosenObject()
	if waiting then
		message.Text = string.format(t("choose"), waiting.name)
		action.Visible = true
		action.Text = if object then string.format(t("chosen"), object.Name) else t("nothing")
	elseif view.kind == "text" and lastScript and lastScript.needsParent and object then
		local already = false
		for _, item in ipairs(object:GetChildren()) do
			already = already or item:GetAttribute(KEY) == lastScript.key
		end
		if not already then
			action.Visible = true
			action.Text = string.format(t("copy"), object.Name)
		end
	end
end

-- parent: cria ali. Sem parent, atualiza os que já existem; moveTo muda o lugar quando há um só.
local function place(data, parent, moveTo)
	local sent = if parent then {} else findSent(data.key)
	local paths = {}
	local keptName = nil
	local ok = record(function()
		if parent then
			table.insert(paths, create(data, parent):GetFullName())
		end
		for _, item in ipairs(sent) do
			local script, kept = update(item, data)
			keptName = kept or keptName
			if moveTo and #sent == 1 and script.Parent ~= moveTo then
				script.Parent = moveTo
			end
			table.insert(paths, script:GetFullName())
		end
	end)
	waiting = nil
	lookForOpen()
	if ok then
		lastScript = data
		local where = table.concat(paths, "\n")
		local text = string.format(t(if parent then "created" else "updated"), data.name, where)
		if keptName then
			text = text .. string.format(t("kept"), keptName)
		end
		view = { kind = "text", text = text }
		draw()
	else
		view = { kind = "failed" }
		draw()
	end
end

local function receive(data)
	waiting = nil
	widget.Enabled = true
	local target = chosenPlace(data.key)
	if #findSent(data.key) > 0 then
		place(data, nil, target)
	elseif target then
		place(data, target)
	elseif not data.needsParent then
		if data.kind == "LocalScript" then
			place(data, game:GetService("StarterPlayer"):FindFirstChildOfClass("StarterPlayerScripts"))
		else
			place(data, game:GetService("ServerScriptService"))
		end
	else
		waiting = data
		draw()
	end
end

local step -- definida no fim do arquivo

local function connectCode()
	local typed = string.gsub(string.upper(codeBox.Text), LETTERS, "")
	if #typed ~= 8 then
		view = { kind = "wrong" }
		draw()
		return
	end
	code = typed
	lastSent = nil
	lastNews = os.clock()
	view = { kind = "connecting" }
	draw()
	step()
end
codeBox.FocusLost:Connect(function(enter)
	if enter then
		connectCode()
	end
end)

local function forgetCode(kind)
	code = nil
	waiting = nil
	lastScript = nil
	open = nil
	view = { kind = kind }
	draw()
end
checkButton.Activated:Connect(function()
	lastNews = os.clock()
	step()
end)
leaveButton.Activated:Connect(function()
	codeBox.Text = ""
	forgetCode("code")
end)

action.Activated:Connect(function()
	if not code then
		connectCode()
		return
	end
	local object = chosenObject()
	if not object then
		return
	end
	if waiting then
		place(waiting, object)
	elseif lastScript then
		place(lastScript, object)
	end
end)

placeButton.Activated:Connect(function()
	listOpen = not listOpen
	lookForOpen()
	draw()
end)

for _, option in ipairs(options) do
	option.button.Activated:Connect(function()
		if not open then
			return
		end
		if option.kind == "auto" then
			choices[open.key] = nil
		elseif option.kind == "folder" then
			choices[open.key] = { id = option.id }
		else
			local object = chosenObject()
			if not object then
				return
			end
			choices[open.key] = { object = object }
		end
		listOpen = false
		-- Se o script já chegou e esperava um lugar, coloca agora.
		local target = chosenPlace(open.key)
		if waiting and waiting.key == open.key and target then
			place(waiting, target)
		else
			draw()
		end
	end)
end

local selectionChanged = Selection.SelectionChanged:Connect(draw)

openButton.Click:Connect(function()
	widget.Enabled = not widget.Enabled
end)
widget:GetPropertyChangedSignal("Enabled"):Connect(function()
	openButton:SetActive(widget.Enabled)
end)
openButton:SetActive(widget.Enabled)

---------- Sempre de olho ----------

local busy = false
local function look()
	local asked = code
	local data, status = read(asked, { "name", "language", "open", "sent" })
	if asked ~= code then
		return
	end
	if status == 404 then
		forgetCode("wrong") -- código errado ou trocado no site
		return
	end
	if not data then
		view = { kind = "offline" }
		draw()
		return
	end
	language = if data.language == "en" then "en" else "pt"
	if type(data.open) == "table" and (not open or open.key ~= data.open.key) then
		lastNews = os.clock()
	end
	open = if type(data.open) == "table" then data.open else nil
	local first = lastSent == nil
	local sent = data.sent or ""
	if sent ~= lastSent then
		local old = first and DateTime.now().UnixTimestampMillis - (tonumber(sent) or 0) > FRESH
		if sent ~= "" and not old then
			-- O script só é baixado quando há um novo.
			local full = read(asked, { "script", "sent" })
			if asked ~= code then
				return
			end
			if not full or type(full.script) ~= "table" then
				view = { kind = "offline" }
				draw()
				return
			end
			lastSent = full.sent
			lastNews = os.clock()
			view = { kind = "ready", name = data.name or "" }
			receive(full.script)
			return
		end
		lastSent = sent
	end
	if view.kind ~= "text" and view.kind ~= "failed" then
		view = { kind = "ready", name = data.name or "" }
	end
	draw()
end

step = function()
	if busy or not code then
		return
	end
	busy = true
	local ok, problem = pcall(look)
	busy = false
	if not ok then
		warn("CodeGator: " .. tostring(problem))
	end
end

local running = true
plugin.Unloading:Connect(function()
	running = false
	selectionChanged:Disconnect()
end)

if PROJECT == "" then
	view = { kind = "setup" }
end
draw()
task.spawn(function()
	while running do
		-- Cada busca conta no limite grátis do banco: com a janela fechada, não procura.
		if widget.Enabled then
			step()
		end
		local pause = if os.clock() - lastNews > QUIET then SLOW else FAST
		local from = os.clock()
		while running and os.clock() - from < pause do
			task.wait(1)
		end
	end
end)
