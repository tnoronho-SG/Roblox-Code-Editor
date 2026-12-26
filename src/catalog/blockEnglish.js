// Blocos em inglês, um por linha: bloco | nome (ou opção, dentro de um grupo) | explicação.
// Entre colchetes no nome ficam os campos do bloco.
const LINES = `
when_game_starts|when the game starts|Runs the blocks inside once, as soon as the game starts. It is the green flag of Roblox.
when_player_joined|joins the game|Tells you when someone joins the game and keeps who it was, under the name you choose.
when_player_left|leaves the game|Runs when a player leaves the game. Good for saving their points before they go.
when_player_died|dies|Runs when the player's character loses all of its health.
when_character_spawned|appears on the map|Runs every time the character appears on the map, even when it comes back after dying.
when_game_loaded|when the game finishes loading|Waits for the game to finish loading on the player's screen, then runs the blocks inside.
when_character_removed|loses the character|Runs just before the character disappears from the map, for example when it is about to respawn.
when_child_added|gets a new item|Tells you when something new is put inside an object, like a part inside a folder.
when_child_removed|loses an item|Tells you when something is taken out of an object.
when_descendant_added|gets something at any level|Tells you when something new appears inside the object, even deep down inside other folders.
when_descendant_removed|loses something at any level|Tells you when something is about to leave the object, even from deep down inside.
when_ancestry_changed|changes place (Parent)|Tells you when the object changes place in the Explorer, like moving from one folder to another.
when_object_touched|is touched|Runs when something touches the part. This is how you make lava, coins and traps!
when_object_stopped_touching|stops being touched|Runs when something stops touching the part.
when_mouse_click|clicks|Runs when the player clicks a part that has a ClickDetector inside.
when_mouse_hover_enter|moves over it|Runs when the mouse moves over a part with a ClickDetector.
when_mouse_hover_leave|moves away|Runs when the mouse moves away from a part with a ClickDetector.
when_proximity_prompt|when the ProximityPrompt [ProximityPrompt] is used|Runs when the player gets close and holds the key shown, like "Press E to open".
when_button_clicked|is clicked|Runs when the player presses a button on the screen. It works with a mouse, a phone and a controller.
when_key_pressed|is pressed|Runs when the player presses the key you choose. It does not count while they are typing in the chat.
when_key_released|is released|Runs when the player lets go of the chosen key. Good for stopping a run, for example.
when_input_changed|moves|Runs when something moves on the controls, like the mouse moving or the wheel turning.
when_tool_used|is used|Runs when the player clicks while holding the tool. Use it to attack with a sword.
when_animation_finished|when the animation finishes|Runs when the animation has just finished playing.
when_sound_finished|finishes|Runs when the sound reaches the end.
when_variable_changed|when the variable changes|Watches a variable and runs the blocks inside when its value changes.
every_second|forever|Repeats the blocks inside forever. It already waits a tiny bit on each turn so the game does not freeze.
every_frame|before drawing (RenderStepped)|Runs on every frame of the screen, about 60 times per second. Use it for cameras and very smooth effects.
when_heartbeat|after physics (Heartbeat)|Runs many times per second, right after the game works out the movements.
when_stepped|before physics (Stepped)|Runs many times per second, right before the game works out the movements.
when_bindable_event|when the BindableEvent fires|Runs when another script on the same side sends a signal through a BindableEvent.
when_mouse_button_1_down|starts being pressed|Runs the moment the click starts, when the finger presses the button.
when_mouse_button_1_up|is let go|Runs the moment the click ends, when the finger lets go of the button.
when_mouse_enter|gets the mouse over it|Runs when the mouse moves onto a button on the screen. You can make it grow or change color.
when_mouse_leave|no longer has the mouse over it|Runs when the mouse leaves a button on the screen. Use it to go back to the normal look.
wait|wait|Takes a break before going on. The number says how many seconds to wait.
if_block|if|Asks a question. If the answer is yes, it runs the blocks inside. If it is no, it skips them all.
if_else_block|if / else|Asks a question: if yes, it runs the top part; if no, it runs the bottom part.
else_if_block|else if|Asks another question when the one before was no. Put it right after an "if".
else_block|else|Runs when none of the questions was a yes. Put it right after an "if".
while_block|while|Repeats the blocks inside while the answer is yes. Put a "wait" inside so the game does not freeze!
repeat_block|repeat|Repeats the blocks inside as many times as you choose.
for_block|for|Repeats while counting, for example from 1 to 10. The variable keeps the current number.
for_each_block|for each|Goes through each item in a table, one at a time, and runs the blocks inside for it.
repeat_until_block|repeat until|Repeats the blocks inside until the answer becomes yes. It always runs at least once.
wait_until_block|wait until|Stops and waits until the condition is true, like waiting for 2 players.
break_block|stop it all|Leaves the loop right away, even if there are turns left.
continue_block|skip to the next turn|Skips the rest of this turn and goes straight to the next one.
return_value_block|return value|Ends the function and gives an answer to whoever called it.
return_block|return|Ends the function here. Nothing after it runs.
try_block|try|Tries to run the blocks inside. If something goes wrong, the game does not break.
catch_block|if it goes wrong|Runs only if the "try" block went wrong. Put it right after that block.
finally_block|at the end, always|Runs after "try", whether it worked or not. Good for tidying up.
execute_block|write code|Write a line of Luau code your own way here. For people who already know how to code!
function_block|with no values|Creates a new command with any name you like. The blocks inside run when you call it.
function_one_parameter_block|with 1 value|Creates a command that takes one piece of information, like "damage" with a value.
function_two_parameters_block|with 2 values|Creates a command that takes two pieces of information, like the player and the points.
call_function_block|call function|Uses a command you already created. Write the same name as the function.
function_reference|function by name|Points to a function by its name, without running it now. Plug it in where a function is needed.
call_function_arguments_block|call function with values|Uses a command you created and sends information to it.
anonymous_function_block|function with no name|A function with no name. Plug it into blocks that need a function and put blocks inside it.
anonymous_function_parameters_block|function with no name, with values|A function with no name that takes information. Plug it in where a function is needed.
set_variable|set variable|Keeps a value in a box with a name. If something was already there, it is replaced.
local_set_variable|local variable = value|Creates a box with a name and puts a value in it. It is the best way to create variables!
compound_variable|change variable with math|Changes the value using itself in the math: add, take away, multiply, divide or join text.
use_variable|variable|Gets the value kept in a variable. Plug it in wherever you want to use that value.
print_block|print|Writes a message in the Output window. It helps you find out what the script is doing.
comment_block|note|A note for people: Roblox ignores it. You can also keep blocks inside it to stay organized.
change_variable|add to variable|Adds a number to the variable. Use a negative number to take away.
rename_variable|change its name|Moves the value to a variable with another name and empties the old one.
local_variable|create empty|Creates an empty variable that only this part of the script knows.
global_variable|create for all scripts (_G)|Creates a variable that other scripts on the same side can see too.
nil_variable|make it empty|Leaves the variable with nothing in it. "nil" means empty.
text_value|text|A piece of text to plug in, like an item name or a message.
number_value|number|A number to plug into another block.
boolean_value|true or false|A "true" or "false" to plug in. It is like a light switch: on or off.
comparison_block|compare|Compares two values and answers yes or no, like "are the points more than 10?".
and_block|and|Is only a yes if both things are true at the same time.
or_block|or|Is a yes if at least one of the two things is true.
not_block|not|Flips the answer: yes becomes no and no becomes yes.
arithmetic_block|math with two numbers|Does math with two numbers. The % gives what is left over from a division and ^ is a power.
unary_operator_block|flip value|Flips a value: "not" swaps yes and no, and "-" changes the sign of the number.
typeof_block|type of|Tells you what type of value this is: "number", "string", "Instance"...
is_nil_block|is it empty (nil)?|Asks if it is empty. Good for knowing if something exists before you use it.
concatenate_block|join text|Sticks two pieces of text together, like "Hi, " and the player's name.
length_block|length|Counts how many letters a text has or how many items a list has.
math_unary_block|with one number|Does math with one number: rounding (round), square root (sqrt), dropping the sign (abs) and more.
math_random_block|from 0 to 1|Picks a random decimal number between 0 and 1.
math_random_range_block|between two numbers|Picks a random whole number between the smallest and the biggest, like rolling a die.
math_binary_block|with two numbers|Uses two numbers: "max" gets the bigger one and "min" gets the smaller one.
move_object_to|go to|Teleports the object or character to a spot on the map. X is sideways, Y is height and Z is forward or back.
move_object_by|move by|Pushes the object from where it is, so you do not need to know its position.
walk_steps|take steps|Makes the object take steps forward, in the direction it is facing.
rotate_object_by|rotate|Turns the part. The values are in degrees: 90 is a quarter turn and 360 is a full turn.
point_object_to|look at|Turns the object to look at a spot on the map. It even works with whole models.
follow|move towards|Moves a little bit towards the spot. Put it in a loop to make the movement smooth.
push|push|Gives the part a push, like kicking a ball. The part cannot be locked (Anchored).
apply_velocity|change its velocity|Sets how fast the part goes and in which direction. It must be loose (not Anchored).
stop_motion|stop|Stops the part right away: it does not move or spin anymore.
set_color|set color|Paints the part by mixing red (R), green (G) and blue (B), each from 0 to 255.
method_call|with no values|Tells the object to do something it knows how to do, like listing what is inside it.
method_call_with_arg|with 1 value|Tells the object to do something and gives it one piece of information, like the name to look for.
method_call_with_args|with 2 values|Tells the object to do something and gives it two pieces of information.
method_call_result|with no values|Tells the object to do something and keeps the answer in a variable.
method_call_result_args|with values|Tells the object to do something with information and keeps the answer in a variable.
method_exists_check|does [Object] have the method [Method]?|Checks if the object knows how to do this action.
method_return_value|with no values|Tells the object to do something and gives the answer to whoever called the function.
method_return_value_args|with values|Tells the object to do something with information and gives the answer to whoever called the function.
property_get|[Object] . [Property]|Reads something about the object, like its name, color or size.
property_set|set [Object] . [Property] = [Value]|Changes something about the object. Example: Transparency = 0.5 makes it half see-through.
local_property_get|local [Variable] = [Object] . [Property]|Reads something about the object and keeps it in a variable.
property_add_assign|add|Increases something about the object, like adding 0.1 to its transparency.
property_sub_assign|take away|Decreases something about the object.
property_mul_assign|multiply|Multiplies something about the object. Times 2 doubles the value!
property_div_assign|divide|Divides something about the object. By 2 leaves half.
property_changed_event|when [Object] . [Property] changes|Runs when something about the object changes, like its color or size.
property_changed_signal|signal of change in [Object] . [Property]|Gets the "signal" that tells you when something changes. It is for people who already know events.
property_type|type of [Object] . [Property]|Tells you what type of value a property is: number, text, color...
attribute_get|attribute of [Object] named [Attribute name]|Reads a label with a value that you stuck on the object, like "Health" or "Price".
attribute_set|set|Sticks a label with a value on the object, like "Price" = 10.
attribute_remove|remove|Takes off the object a label you had stuck on it.
game_ref|game|The whole game. Everything that exists is inside it.
workspace_ref|workspace (the map)|The 3D world: where the parts and characters you see are.
object_reference|object|Points to an object in the game. Example: workspace.Door or script.Parent.
object_name|name (Name)|The name of the object, just like it shows in the Explorer.
object_parent|where it is (Parent)|Where the object is kept: its folder or "parent" object.
object_class_name|type (ClassName)|The type of the object, like "Part", "Sound" or "Model".
object_archivable|can it be copied? (Archivable)|Says if the object can be copied with Clone.
object_find_first_child|by name|Looks for something by name inside the object. If it finds nothing, it gives back empty (nil).
object_find_first_child_recursive|by name, in all folders|Looks by name inside the object and also inside its folders.
object_wait_for_child|wait for [Name] inside [Object]|Waits for something to appear inside the object, then gets it. It avoids errors while the game loads.
object_find_first_child_of_class|by type|Looks inside the object for the first thing of a type, like a "Humanoid".
object_find_first_child_which_is_a|by type or similar|Looks for the first thing of a type or a similar one. "BasePart" finds any part.
object_get_children|everything inside (GetChildren)|Makes a list of everything directly inside the object.
object_get_descendants|everything, in all folders (GetDescendants)|Makes a list of everything inside the object, even deep down in its folders.
object_is_a|is of the type?|Asks if the object is of a type, like "BasePart" (a part).
object_is_descendant_of|is inside?|Asks if the object is inside another one.
object_get_full_name|full path (GetFullName)|Shows the full path to the object, like Workspace.House.Door.
object_clone|copy [Object]|Makes an exact copy of the object. Then say where it goes by changing its Parent.
object_destroy|the object (Destroy)|Deletes the object from the game for good.
object_clear_all_children|everything inside it|Deletes everything inside the object but leaves the object there.
object_get_attributes|all attributes|Gets all the labels stuck on the object at once.
object_is_property_modified|had this property changed?|Asks if this property was changed or is still the original.
object_set_network_owner|who moves [Object] is [Player]|Chooses which player works out the movement of the part, so it moves smoothly on their screen.
object_get_network_owner|who moves it (NetworkOwner)|Shows which player is working out the movement of the part.
instance_new|create object [Class name]|Creates a new object of the type you choose. It only appears after you change its Parent.
instance_new_with_parent|create object [Class name] inside [Parent]|Creates a new object and puts it inside another one.
game_get_children|everything inside game|Lists everything directly inside the game.
game_get_descendants|everything in the game, all folders|Lists everything that exists in the game. It can be a huge list!
game_is_loaded|has the game loaded?|Asks if the game has already finished loading.
workspace_current_camera|the player's camera|The player's camera: their eyes in the game.
world_gravity|gravity|The force that pulls everything down. Normal is 196.2; with less, everyone jumps higher.
world_fallen_parts_destroy_height|height where falling parts are deleted|The height far below where falling parts are deleted.
world_streaming_enabled|does the map load bit by bit?|Says if the map loads bit by bit, only what is near the player.
world_streaming_min_radius|smallest loaded distance|The distance around the player that is always loaded.
world_streaming_target_radius|biggest loaded distance|How far the game tries to load the map.
world_get_part_bounds_in_box|in a box|Lists the parts inside an invisible box. Good for sword hits.
world_get_part_bounds_in_radius|in a ball|Lists the parts inside an invisible ball. Good for explosions and area powers.
world_get_parts_in_part|touching a part|Lists the parts that are touching or inside another part.
world_raycast|cast a ray from [Origin] towards [Direction]|Shoots an invisible ray and tells you what it hit. It is used for lasers and to find the ground.
world_object_position|position (Position)|The spot on the map where the part is.
world_object_cframe|position and rotation (CFrame)|The position and rotation of the part together in one value.
world_object_orientation|rotation (Orientation)|Which way the part is turned, in degrees.
world_object_size|size (Size)|The size of the part: width, height and length.
world_object_pivot_offset|pivot distance (PivotOffset)|The distance between the middle of the part and the point it turns around.
world_object_pivot_to|move [Object] to the CFrame [CFrame]|Moves the whole part or model to a position with a rotation (CFrame).
world_object_get_pivot|position of a model (GetPivot)|Gets the position and rotation of the part or model.
world_object_get_bounding_box|box around a model|Measures the invisible box that fits around a model.
world_object_get_extents_size|size of a model|Shows the total size of a model.
world_terrain|the terrain|The terrain of the map: grass, water, mountains...
world_terrain_water_color|water color|The color of the terrain water.
world_terrain_water_transparency|water transparency|How well you can see through the water. 0 is not at all and 1 is completely.
world_terrain_water_wave_size|wave size|The size of the waves in the water.
world_terrain_water_wave_speed|wave speed|How fast the waves in the water go.
sound_play|play|Plays the sound from the beginning.
sound_stop|stop|Stops the sound and goes back to the beginning.
sound_pause|pause|Pauses the sound. You can carry on from where it stopped later.
sound_resume|resume|Carries on the sound from where it was paused.
sound_playing|is it playing?|Asks if the sound is playing now.
sound_volume|volume (Volume)|The volume of the sound. The bigger the number, the louder it is.
sound_playback_speed|speed (PlaybackSpeed)|The speed of the sound. 2 is fast and squeaky; 0.5 is slow and deep.
sound_time_position|current second (TimePosition)|Which second the sound is at now.
sound_time_length|total length (TimeLength)|How many seconds the sound has in total.
sound_looped|does it repeat? (Looped)|Says if the sound starts again by itself when it ends.
sound_sound_id|sound number (SoundId)|The number that says which Roblox sound will play.
sound_rolloff_max_distance|biggest distance|Past this distance, nobody can hear the sound anymore.
sound_rolloff_min_distance|full volume distance|Up to this distance, the sound is heard at full volume.
sound_rolloff_mode|how it fades|The way the sound gets quieter as you move away.
sound_loaded|loads|Runs when the sound finishes loading and is ready to play.
sound_did_loop|starts over|Runs every time a repeating sound completes one turn.
sound_service_play_local_sound|play for one player only|Plays a sound that only this player hears. Good for menu clicks.
sound_service_ambient_reverb|echo of the place|The echo of the place: a cave, a bathroom, a forest...
sound_service_respect_filtering_enabled|sound only on the player's screen?|Says if a sound played by a player stays only on their screen.
set_walk_speed|set walk speed|Changes the speed of the character. Normal is 16; try 32 to run!
character_humanoid|Humanoid|The part of the character that takes care of health, speed and jumping.
character_humanoid_root_part|center part (HumanoidRootPart)|The invisible part in the center of the character. It says where the character is.
character_head|head (Head)|The head of the character.
character_primary_part|main part (PrimaryPart)|The main part of the character, used to move all of it.
humanoid_health|health (Health)|How much health the character has now.
humanoid_max_health|full health (MaxHealth)|The most health the character can have. Normal is 100.
humanoid_walk_speed|speed (WalkSpeed)|How fast the character walks.
humanoid_jump_power|jump power (JumpPower)|The strength of the jump, in the old Roblox way.
humanoid_jump_height|jump height (JumpHeight)|How high the character jumps.
humanoid_auto_rotate|does it turn by itself?|Says if the character turns by itself towards where it is walking.
humanoid_sit|is it sitting?|Says if the character is sitting.
humanoid_platform_stand|is it floppy? (PlatformStand)|When it is on, the character goes floppy and cannot walk.
humanoid_floor_material|floor it is on (FloorMaterial)|What kind of floor the character is standing on: grass, wood, air...
humanoid_move_direction|walking direction (MoveDirection)|Which way the character is walking.
humanoid_root_part|center part (RootPart)|The center part of the character, taken from the Humanoid.
humanoid_take_damage|take health|Takes health from the character. Anyone with a shield (ForceField) loses nothing.
humanoid_move|walk in a direction|Makes the character walk in a direction.
humanoid_move_to|walk to|Tells the character to walk to a spot on the map. Good for monsters and pets.
humanoid_change_state|change its state|Changes what the character is doing, like jumping, falling or swimming.
humanoid_get_state|current state (GetState)|Shows what the character is doing: running, jumping, falling...
humanoid_equip_tool|hold tool|Puts the tool in the character's hand.
humanoid_unequip_tools|put tools away|Takes the tool out of the hand and puts it in the backpack.
humanoid_died|dies|Runs when the character's health reaches zero.
humanoid_state_changed|changes state|Runs when the character changes what it is doing, like from running to jumping.
humanoid_health_changed|changes health|Runs when the health changes. Perfect for a health bar!
humanoid_move_to_finished|reaches its goal|Runs when the character gets where you sent it or gives up.
jump_character|jump|Makes the character jump.
play_sound|play sound|Plays a sound by its ID. If the sound is not in the world yet, it creates it.
show_text|show text|Writes text on a sign on the screen (TextLabel).
local_player|this player (LocalPlayer)|The player on this screen: you! It only works in a LocalScript.
players_get_players|all of them|Makes a list of all the players on the server.
players_get_player_from_character|by character|Finds out which player a character belongs to. It helps you know who touched a part.
players_get_player_by_user_id|by account number|Finds a player on the server by their account number.
player_name|username (Name)|The player's username.
player_display_name|nickname (DisplayName)|The nickname shown above the player's head.
player_user_id|account number (UserId)|The player's account number. It never changes, so it is the best one for saving data.
player_account_age|account age in days|How many days old the player's account is.
player_character|character (Character)|The player's character on the map.
player_team|team (Team)|The team the player is on.
player_team_color|team color|The color of the player's team.
player_neutral|has no team? (Neutral)|Says if the player has no team.
player_load_character|respawn|Makes the player spawn again with a brand-new character.
player_kick|kick from the game|Removes the player from the game and shows them a message.
for_each_player_in_players_get_players|for each [Player] in the game|Runs the blocks inside for each player on the server. You can give coins to everyone!
tools_player_backpack|backpack (Backpack)|The player's backpack, where tools are kept.
tools_tool_enabled|can it be used? (Enabled)|Says if the tool can be used now.
tools_tool_requires_handle|does it need a Handle?|Says if the tool needs a part called Handle.
tools_tool_can_be_dropped|can it be dropped?|Says if the player can drop the tool on the ground.
tools_tool_grip|grip (Grip)|How the hand holds the tool.
tools_tool_grip_pos|grip point (GripPos)|The point where the hand holds the tool.
tools_tool_grip_forward|front side (GripForward)|Which way the front of the tool faces in the hand.
tools_tool_grip_right|right side (GripRight)|Which way the right side of the tool faces in the hand.
tools_tool_grip_up|top side (GripUp)|Which way the top of the tool faces in the hand.
tools_tool_deactivated|stops being used|Runs when the player lets go of the click with the tool in hand.
tools_tool_activate|use|Uses the tool as if the player had clicked.
tools_tool_deactivate|stop using|Pretends the player let go of the click on the tool.
tools_tool_handle|handle (Handle)|The handle of the tool: the part that stays in the hand.
tools_give_tool_to_player|give to player|Gives the tool to the player by putting it in their backpack.
tools_remove_tool_from_player|take from player|Takes the tool away from the player.
tools_get_equipped_tool|tool in hand|Shows which tool the player is holding. If there is none, it gives back empty.
tools_when_equipped|goes to the hand|Runs when the tool goes to the hand, and also gives you the player's mouse.
tools_when_unequipped|leaves the hand|Runs when the tool leaves the player's hand.
teams_get_teams|all teams|Makes a list of all the teams in the game.
teams_get_children|everything inside|Lists what is inside the teams helper.
teams_team_added|is created|Runs when a new team is created.
teams_team_removed|is removed|Runs when a team is deleted.
teams_team_color|color (TeamColor)|The color of the team.
teams_team_auto_assignable|do players join it by themselves?|Says if people who join the game can be put on this team by itself.
teams_set_player_team|put on the team|Puts the player on a team.
teams_set_player_neutral|with or without a team|Chooses if the player has no team or not.
teams_get_team_players|players|Lists the players on a team.
teams_for_each_player|for each [Player] on the team [Team]|Runs the blocks inside for each player on the team.
teams_player_leaderstats|scoreboard folder (leaderstats)|The player's scoreboard folder.
teams_value_value|value kept in [Value]|The number or text that is kept in the value.
teams_get_statistic|from the scoreboard of [Player], get [Name]|Gets an item from the player's scoreboard by its name.
teams_set_statistic|change to|Changes the value of an item on the player's scoreboard.
teams_change_statistic|add|Adds points to the player's scoreboard. Use a negative number to take away.
teams_statistic_changed|changes (with the new value)|Runs when an item on the scoreboard changes, and gives you the new value.
teams_statistic_value_changed|changes (without the value)|Runs when the number of a scoreboard item changes.
admin_is_administrator|is an administrator?|Asks if the player is an administrator, who runs the game.
admin_is_moderator|is a moderator?|Asks if the player is a moderator, who helps take care of the game.
admin_add_administrator|add administrator|Makes someone an administrator using their account number.
admin_remove_administrator|remove administrator|Takes away someone's administrator power.
admin_add_moderator|add moderator|Makes someone a moderator using their account number.
admin_remove_moderator|remove moderator|Takes away someone's moderator power.
admin_check_permission|has the permission?|Asks if the player has permission to do something.
admin_set_permission|give permission|Gives the player a permission, like being able to kick.
admin_get_role|which role?|Shows the player's role: Administrator, Moderator or Player.
admin_set_role|change role|Changes the player's role.
admin_execute_command|run command [Command]|Runs a written command, like "/kick Name". First, check that whoever asked is an admin!
admin_command_received|when [Player] writes the command [Command]|Runs when the player writes in the chat. Good for making admin commands.
admin_if_has_permission|has the permission|Runs the blocks inside only if the player has the permission.
admin_if_is_administrator|is an administrator|Runs the blocks inside only if the player is an administrator.
admin_if_is_moderator|is a moderator|Runs the blocks inside only if the player is a moderator or an administrator.
admin_ban_player|ban|Bans the player: they cannot join anymore. Use it very carefully!
admin_unban_user|remove ban|Lets someone who was banned play again, using their account number.
admin_teleport_player|teleport|Takes the player to a spot on the map right away.
admin_send_message_all|send message to everyone: [Message]|Shows a message on the screen of all players.
multiplayer_remote_event_fire_server|to the server|The player sends a message to the server. Use it in a LocalScript.
multiplayer_remote_event_fire_client|to one player|The server sends a message to only one player.
multiplayer_remote_event_fire_all_clients|to all players|The server sends a message to all players.
multiplayer_remote_function_invoke_server|on the server|The player asks the server something and waits for the answer.
multiplayer_remote_function_on_server_invoke|on the server, with a function|Sets how the server answers the players' questions. Use "return" inside.
multiplayer_remote_function_invoke_client|on a player|The server asks the player something. Careful: if they leave, the answer never comes.
multiplayer_remote_function_on_client_invoke|on the player, with a function|Sets how the player's screen answers the server.
multiplayer_when_remote_event_server|at the server|Runs on the server when a player sends a message, and says who sent it.
multiplayer_when_remote_event_client|at the player|Runs on the player's screen when the server sends a message with information.
multiplayer_when_remote_function_server|on the server|Answers a player's question on the server. Put a "return value" inside.
multiplayer_when_remote_function_client|on the player|Answers the server's question on the player's screen.
services_get_service|get service [Service]|Gets any Roblox helper by choosing it from a list.
services_localization_get_translator|translator for [Player]|Gets the translator for the player's language.
services_tween_create|create animation of [Object] with [Info] and [Properties]|Prepares a smooth animation of an object. After that, you need to call Play.
services_debris_add_item|delete [Object] after [Time] seconds|Deletes the object after a few seconds, without stopping the script.
services_collection_add_tag|add|Sticks a tag on the object, like "Lava".
services_collection_remove_tag|remove|Takes a tag off the object.
services_collection_has_tag|does the object have it?|Asks if the object has a tag.
services_collection_get_tagged|get everything that has it|Lists all the objects with the same tag.
services_run_is_server|on the server?|Asks if this script is running on the server.
services_run_is_client|on the player?|Asks if this script is running on the player's computer.
services_run_is_studio|in Studio?|Asks if the game is open in Roblox Studio, being tested.
services_http_json_encode|turn into text (JSON)|Turns a table into text, to save it or send it.
services_http_json_decode|read the text (JSON)|Turns the text back into a table.
services_http_generate_guid|create a unique code|Creates a unique code that never repeats.
services_marketplace_prompt_product_purchase|a product|Shows the player the window to buy a product with Robux.
services_teleport|take [Player] to the place [PlaceId]|Takes the player to another map or game using its number.
services_pathfinding_create_path|create path with [Configuration]|Prepares a path that goes around obstacles.
datastore_get_data_store|normal|Opens a drawer of saved data by name, like "PlayerData".
datastore_get_ordered_data_store|in order (ranking)|Opens a drawer that stays in order. Perfect for a ranking!
datastore_get_async|the value of a key|Gets from the drawer what was saved with this key.
datastore_set_async|the value of a key|Saves a value in the drawer with a key, like the player's number.
datastore_update_async|update with a function|Updates a saved value using a function. It is safer than just saving over it.
datastore_increment_async|add to the value|Adds a number to the value that is already saved.
datastore_remove_async|delete the value|Deletes what was saved with this key.
datastore_get_version_async|an old version|Gets an old version of saved data, like going back in time.
datastore_list_versions_async|the list of old versions|Lists the old versions of saved data.
datastore_remove_version_async|delete an old version|Deletes an old version of saved data.
datastore_get_data_store_scope|normal, in a section|Opens a drawer of data inside a section, like "season1".
datastore_get_ordered_data_store_scope|in order, in a section|Opens a drawer in order inside a section.
datastore_save_player|save|Saves the player's data. The hard part already comes ready in the code!
datastore_load_player|load|Loads the player's data. If it is their first time, it creates new data.
datastore_create_default_data|create starting data in [Table]|Creates the data for someone who is just starting: 0 coins and level 1.
datastore_has_player_data|is the data of [Player] loaded?|Asks if the player's data has already been loaded.
datastore_when_loaded|is loaded|Runs when the player's data finishes loading.
datastore_when_saved|is saved|Runs when the player's data is saved successfully.
datastore_try_execute|try to run|Tries to do something that can fail, like saving, without breaking the game.
datastore_if_error|if there was an error|Runs if the "try to run" before it went wrong.
datastore_retry_save|try to save [Attempts] times|Tries again a few times. Put the block that saves inside.
datastore_auto_save|save by itself every [Seconds] seconds|Repeats the blocks inside from time to time, to save by itself.
datastore_save_on_server_close|when the server closes|Runs when the server is about to close. It is the last chance to save everything.
input_began|starts being used|Runs when any key, click or touch starts.
input_ended|stops being used|Runs when any key, click or touch ends.
input_is_key_down|a key|Asks if a key is being held down now.
input_is_mouse_button_pressed|a mouse button|Asks if a mouse button is being held down now.
input_get_mouse_location|mouse position|Shows where the mouse is on the screen.
input_mouse_behavior|mouse behavior|How the mouse behaves: free or locked in the middle of the screen.
input_mouse_icon_enabled|does the mouse arrow show?|Says if the mouse arrow shows.
input_keyboard_enabled|is there a keyboard?|Asks if the player has a keyboard.
input_mouse_enabled|is there a mouse?|Asks if the player has a mouse.
input_gamepad_enabled|is there a controller?|Asks if the player has a controller connected.
input_touch_enabled|is there a touch screen?|Asks if the player uses a touch screen, like on a phone.
input_key_code|key (KeyCode)|Which key was pressed. Use it inside a keyboard event.
input_user_input_type|type (UserInputType)|Where the input came from: keyboard, mouse, touch or controller.
input_position|position (Position)|Where on the screen the click or touch happened.
input_delta|how much it moved (Delta)|How much the mouse or finger moved.
input_changed_signal|when the input [Input] changes|Runs when this input from the player changes while it is happening.
context_action_bind_action|to a key|Connects a key to a function and can also create a button on phones.
context_action_bind_action_priority|to a key, with priority|Connects a key to a function and chooses which comes first if there is another one.
context_action_unbind_action|one action|Turns off an action that was connected to a key.
context_action_unbind_all_actions|all actions|Turns off all the actions connected to keys.
context_action_set_title|change the text|Writes a name on the button that shows up on phones.
context_action_set_position|change the place|Chooses where the button shows up on the phone screen.
advanced_local_function|local function [Name] with [Parameters]|Creates a function just for this script, with as many pieces of information as you want.
advanced_do|group of blocks (do)|Puts blocks together in a group. Local variables created inside only exist there.
advanced_for_pairs|for each [Key] and [Value] in the table [Table]|Goes through each key and value in a table.
advanced_task_spawn|run now (spawn)|Runs a function at the same time as the rest of the script.
advanced_task_defer|run at the end of the frame (defer)|Runs a function right after the script finishes what it is doing.
advanced_task_delay|run later (delay)|Waits a few seconds and runs a function, without stopping the script.
advanced_task_cancel|cancel (cancel)|Cancels a task that was going to run.
advanced_coroutine_create|create (create)|Creates a task that can stop halfway and carry on later.
advanced_coroutine_resume|resume coroutine [Coroutine] with [Arguments]|Starts or carries on a task that was stopped.
advanced_coroutine_yield|pause coroutine|Pauses the task until someone tells it to carry on.
advanced_coroutine_wrap|turn into a function (wrap)|Turns a function into a task that is easy to call.
advanced_coroutine_status|see its state (status)|Tells you if the task is running, stopped or already finished.
advanced_pcall|without breaking (pcall)|Tries to run a function and tells you if it worked, without breaking the game.
advanced_xpcall|and call another if it fails (xpcall)|Tries to run a function and, if there is an error, calls another one to deal with it.
advanced_error|error, and stop (error)|Stops everything and shows an error with your message.
advanced_assert|error if false (assert)|Checks if something is true. If it is not, it stops and shows the message.
advanced_warn|warning (warn)|Shows a yellow warning in the Output window.
advanced_tostring|text (tostring)|Turns any value into text.
advanced_tonumber|number (tonumber)|Turns text into a number. If it cannot, it gives back empty.
advanced_select|from position [Index] of the values [Arguments]|Gets the information starting from a position in the list of values.
advanced_unpack|its separate items (unpack)|Takes the items out of the list and gives them one by one.
advanced_table_insert|put at the end (insert)|Puts an item at the end of the list.
advanced_table_remove|remove from the table [Table] position [Index]|Removes an item from the list by its position.
advanced_table_sort|sort (sort)|Puts the list in order.
advanced_table_concat|items as one text (concat)|Joins the items of the list into one text.
advanced_table_find|position of an item (find)|Looks for an item in the list and tells you its position.
advanced_table_clone|a copy (clone)|Makes a copy of the table.
advanced_table_clear|empty it (clear)|Empties the whole table.
advanced_string_upper|make it uppercase (upper)|Turns the whole text into CAPITAL LETTERS.
advanced_string_lower|make it lowercase (lower)|Turns the whole text into small letters.
advanced_string_sub|cut out a piece (sub)|Cuts out a piece of the text, from one letter to another.
advanced_string_find|find a word (find)|Looks for a word in the text and tells you where it starts.
advanced_string_match|find a pattern (match)|Looks for a pattern in the text and gives you what it found. "%d+" finds numbers.
advanced_string_gsub|swap parts (gsub)|Swaps parts of the text for something else.
advanced_string_split|split into a list (split)|Cuts the text into a list, using a separator like a comma.
advanced_string_format|fill in the gaps (format)|Builds a text with gaps to fill in, like "You have %d coins".
advanced_setmetatable|give the table [Table] the rules [Metatable]|Gives special rules to a table. It is the base for creating classes in Luau.
advanced_getmetatable|rules of the table [Table]|Shows the special rules of a table.
advanced_export_type|for other scripts (export)|Creates a type of data that other scripts can use too.
advanced_type_alias|only in this script|Gives a name to a type of data, to make the code clearer.
advanced_type_assertion|[Variable] is of the type [Type]|Tells Studio what type of value this is. It helps you find mistakes.
advanced_require|load module [ModuleScript]|Loads a ModuleScript and gets what it offers. Good for reusing code.
advanced_module_return|module returns [Value]|Gives back the module's table. It is the last line of a ModuleScript.
advanced_script|this script|This script right here, the one that is running.
advanced_script_parent|where the script is (script.Parent)|The object the script is kept in. If it is inside a part, it is the part!
advanced_script_name|name of this script|The name of this script.
advanced_script_full_name|full path of this script|The full path to this script in the Explorer.
advanced_global|_G|A variable that all the scripts on the same side can see.
advanced_shared|shared|Another place to share values between scripts on the same side.
advanced_enum|enum: [Category] . [State]|Chooses an official Roblox option, like a material or a key.
advanced_vector3_new|Vector3 (position or size)|A spot or size in 3D: X (sideways), Y (height) and Z (forward and back).
advanced_cframe_new|CFrame (position)|A position that also keeps the rotation of the object.
advanced_cframe_angles|CFrame (rotation)|Only the rotation, in radians. Tip: 90 degrees is math.rad(90).
advanced_color3_new|color, from 0 to 1|A color with red, green and blue, each from 0 to 1.
advanced_color3_rgb|RGB color, from 0 to 255|A color with red, green and blue, each from 0 to 255.
advanced_udim2_new|UDim2 (screen, percent and pixels)|A position or size on the screen: one part in percent and another in pixels.
advanced_brickcolor_new|color by name (BrickColor)|A ready-made Roblox color by name, like "Bright red".
advanced_raycast_params_new|ray rules (RaycastParams)|The rules of an invisible ray, like what it should ignore.
advanced_overlap_params_new|search rules (OverlapParams)|The rules for looking for parts in an area.
advanced_tween_info_new|animation time (TweenInfo)|Says how long a smooth animation lasts.
advanced_number_sequence_new|number that changes (NumberSequence)|A number that can change over time. It is used in particles.
advanced_number_range_new|range (NumberRange)|A range between two numbers. It is used in particles.
advanced_datetime_now|now (DateTime)|The date and time right now.
advanced_os_time|date in seconds (os.time)|The seconds that have passed since 1970. Good for daily prizes.
advanced_os_date|written date (os.date)|Shows the date and time in the format you want.
advanced_time|game time (time)|How many seconds the game has been running.
advanced_profile_begin|start|Starts measuring how long a piece of code takes.
advanced_profile_end|finish|Ends the measurement that started with profilebegin.
when_player_touches|is touched by a player|Runs only when a player touches the object, and tells you who it was. Perfect for coins and lava!
event_connect|connect event to function|Connects something that happens to a function. When it happens, the function runs.
when_event|when an event happens|Runs the blocks inside when the event you wrote happens.
bind_render_step|run function every frame|Runs a function on every frame of the game, nonstop. Good for moving the camera.
create_instance|create object with a name|Creates a new object, like smoke or light, and keeps it in a variable. Then choose where it goes by changing its Parent.
player_membership|membership (MembershipType)|Says if the player's account is a normal one or Premium.
player_locale|language (LocaleId)|Says the player's language, like "en-us".
humanoid_hip_height|height from the floor (HipHeight)|Says how high above the floor the character stands.
humanoid_rig_type|body type (RigType)|Says the body type: R6 has 6 parts and R15 has 15.
world_object_velocity|velocity (AssemblyLinearVelocity)|Says how fast the part is moving and where to.
world_object_mass|mass (AssemblyMass)|Says the weight of the part together with everything stuck to it.
world_server_time|server time|Says the server time, the same for all players.
sound_loudness|loudness now (PlaybackLoudness)|Says how strong the sound is right now. Good for dancing lights.
input_preferred|what the player uses (PreferredInput)|Says what the player uses: keyboard and mouse, controller or touch.
advanced_vector2_new|Vector2 (place on the screen)|Creates a spot on the screen, with X and Y.
advanced_color3_hsv|rainbow color (HSV)|Creates a rainbow color. The three numbers go from 0 to 1.
advanced_udim2_scale|UDim2 (screen, percent only)|Creates a size on the screen in percent: 0.5 is half.
advanced_string_len|count letters (len)|Counts how many characters the text has. Letters with accents count as more than one.
advanced_string_reverse|reverse (reverse)|Writes the text backwards.
advanced_string_rep|repeat (rep)|Repeats the text as many times as you ask.
advanced_os_clock|precise stopwatch (os.clock)|A very precise stopwatch. Good for measuring how long something took.
when_player_chatted|writes in the chat|Runs when the player writes something in the chat, and keeps the message.
when_attribute_changed|when the attribute changes|Runs when the value of a label on the object changes.
for_step_block|count with a step|Counts by jumping from step to step. With step -1 you can make a countdown!
delay_block|after some seconds, do|Waits a few seconds and runs the blocks inside, without stopping the rest of the script.
spawn_block|at the same time, do|Runs the blocks inside at the same time as the rest of the script.
cooldown_block|cooldown: only once every|Only lets it run again after a few seconds. It avoids repeated attacks and clicks.
if_expression|choose value (if)|Chooses between two values: one if the condition is true and another if it is not.
clamp_block|limit between|Keeps a number between the smallest and the biggest, like health between 0 and 100.
distance_block|distance between|Measures the distance between two parts. Good for knowing if an enemy is close.
custom_expression|your own expression|Write your own math or expression in Luau and plug it in anywhere.
table_new|empty table|An empty table, ready to keep many things.
table_list|list|A list that already has items. Separate each one with a comma.
table_get|get from table|Gets an item from the table by its position or name.
table_set|put in table|Keeps an item in the table in a position or under a name.
create_part|create part|Creates a part in the world with a size and position. You can build bridges with code!
local_clone|copy into the world|Copies an object and puts the copy in the world, in the position you choose.
weld_parts|weld two parts|Sticks two parts together so they move as one.
tween_property|animate property|Changes something little by little, with animation. Great for doors and effects.
emit_particles|emit particles|Lets out many particles at once, like confetti or sparks.
create_explosion|create explosion|Creates an explosion on the map. Careful: it hurts characters that are close!
raycast_ignore|cast a ray ignoring an object|Shoots an invisible ray that ignores an object and keeps what it hit.
screen_message|show message on screen|Shows a big message on the player's screen for 4 seconds.
set_visible|show or hide on screen|Shows or hides something on the screen, like a menu.
heal_humanoid|heal|Gives health back to the character, without going past the maximum.
set_jump_height|change jump height|Changes how high the jump is. Normal is 7.2.
local_humanoid|get the Humanoid|Gets the character's Humanoid and keeps it in the variable "humanoid" to use later.
play_animation|play animation|Makes the character play an animation using its ID.
npc_walk_path|walk avoiding walls|Makes a character walk to a spot while going around walls.
leaderstat_quick|create scoreboard with a value|Creates the player's whole scoreboard with one number, like "Coins", in just one block.
datastore_safe_load|load|Loads saved data and tells you if it goes wrong, without breaking the game.
datastore_safe_save|save|Saves data and tells you if it goes wrong, without breaking the game.
datastore_update_body|update saved value|Gets the saved value (oldValue) and saves what you return. It is the safest way to change data.
for_each_tagged|for each object with the tag|Runs the blocks inside for each object with the tag, like all the "Lava" parts.
gamepass_owns|does the player own the Game Pass?|Asks if the player bought a Game Pass.
gamepass_prompt|a Game Pass|Shows the player the window to buy a Game Pass.
process_receipt|when a product is bought|Runs when someone buys a product. Give the prize in here!
when_input_action|when the InputAction is pressed|Runs when an InputAction is pressed: the newest Roblox way to read controls.
metamethod_name|name of a table rule|Chooses from a list the name of a special table rule, like "__index".
`;

const entries = LINES.trim().split('\n').map(line => line.split('|'));
export const englishNames = Object.fromEntries(entries.map(([key, name]) => [key, name]));
export const englishDescriptions = Object.fromEntries(entries.map(([key, , text]) => [key, text]));
