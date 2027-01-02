/* Market List — the app. v2.19: moved out of index.html byte for byte (the reference data and the drawings moved to
   ./data/). Loaded by index.html as /js/app.js?v=<version>. Every ?v= in index.html, in this file's imports and in
   sw.js's PRECACHE is the version number and changes with it (node .claude/tools/bump.js N.NN), so a phone never
   pairs a new page with an old file. */
/* v2.15: the Firebase SDK lives in the repo (vendor/firebasejs/, see its README), so the service worker can keep
   it on the phone with the page and the app opens without signal. It used to come from www.gstatic.com. */
import { initializeApp } from "/vendor/firebasejs/10.12.2/firebase-app.js";
import * as FS from "/vendor/firebasejs/10.12.2/firebase-firestore.js";   /* v2.55: a namespace import, passed to js/store.js */
import { storeInit, storeReady, storeStop, storeAlive, isAssertion, ref, listen, put, putField, has, col, listenAll, putMany, canSplit, del, tx, gone, tally, many, steps, now as srvNow, top as topOf, few, read, read as readRec } from "./store.js?v=4.14";   /* v2.55 (architecture review S8/S10): the database, one door */
import { DEFAULT_CATS, MEAT_SUBS, DICT, WALL_TINTS, TINT_BAND, AISLES_DAND, STORES, DEFAULT_CAT_IMG, MEAT_DEFAULT_SUBS, EMOJI_LIB, CATS13, TYPE_CAT13, TYPE_CAT9, OLD_CAT13, NOTE_HINTS } from "./data/catalog.js?v=4.14";
import { DRAWN, CATMARK, DRAW_EXACT, DRAW_HINTS } from "./data/drawings.js?v=4.14";
import { libEmpty, libNorm, libFold, libWant, sameStyles } from "./stylesync.js?v=4.14";
import { CHAINS, membNorm, periodOf, chainOfStore, discountSeen, stockUp, stockTotal, setRowQty } from "./tenpct.js?v=4.14";
import { compareStores, worthIt } from "./compare.js?v=4.14";
import { shareChain, sharedKey, sharedMedian, sharedRecords } from "./shared.js?v=4.14";   /* v2.47: shared shelf prices (opt-in) */
import { SPEND_MAX, monthKey, prevMonth, spendEntry, spendLog, spendFromPrices, spendMonths, spendMonth } from "./spend.js?v=4.14";
import { parseAisleLine, mapAisles, mapRank, guideJoin, aisleTypeOf, isFruit } from "./aisles.js?v=4.14";
import { code128SVG, reconcile, nameScore, cardBrand } from "./till.js?v=4.14";
import { pickFile, hasGeolocation, getPosition, wakeLockSupported, requestWakeLock, hasShare, canShare, share, hasClipboard, copyText, vibrate, barcodeSupported, detectBarcodes, speechRecognitionCtor, isAppleMobile, isHomeScreenApp, safariUrl, isNativeApp, takeOutsideText, onOutsideText, canPaste, readText } from "./platform.js?v=4.14";   /* v2.43 (architecture review A3): the phone's features, one door */
import { UNIT_TABLE, roundAmt, scaleAmt, mergeAmt, pickAmt, readAmt } from "./amounts.js?v=4.14";   /* v2.43 (architecture review L17) */
import { parseEntry, parseLines, pickListFromText, looksLikeSentence } from "./parse.js?v=4.14";   /* v2.46 (architecture review L17, phase 3): the text parser */
import { canon, itemSig, stampItems, pruneTomb, mergeItems, itemsSig, unsentPick, unsentFields, unsentPut } from "./merge.js?v=4.14";   /* v2.51 (architecture review S8): items merged one by one */
import { tr, trf, LANGS, langOf } from "./i18n.js?v=4.14";   /* v2.45 (architecture review S17): the app in French as well as English */
import { PHOTO_MAX_PX, PHOTO_QUALITY, newPhotoId, photoOk, photoRecord, photoGone } from "./photos.js?v=4.14";   /* v2.96: photos on items (Option B) — removable, see the PHOTOS block */
import { CARD_MAX, cardChainOf, cardChain, cardWords, cardNumFmt, cardsParse, cardForStore, cardMove, cardOpenTarget, cardRoom } from "./cards.js?v=4.14";   /* v3.04: the cards' logic (architecture review L17) */
import { isPreviewHost, firebaseConfigFor } from "./env.js?v=4.14";   /* v3.05 (H2): previews use their own database */
import { tileCols, amtText, tileFit } from "./tile.js?v=4.14";   /* v3.24: the one tile — docs/tile-spec.md */
import { TRIP_MS, tripOn, tripTouch, tripArrivals, tripSeen, tripLine } from "./trip.js?v=4.14";   /* v3.89: what others add while you shop */
import { canTalkRec, talkRecOn, setTalkRec, openTalk } from "./talkrec.js?v=4.14";   /* Talk without the keyboard on an iPhone */
import { ADD_COLS, addSide, setAddSide, addCol, setAddCol, addOrder, addOrderUp, openFan, closeFan, fanIsOpen, wirePlus, quickWay } from "./addfan.js?v=4.14";   /* the round +, on Shop and on Plan, and the column of ways it opens */
import { askPhoto, closePhotoAsk, photoAskOpen, isPicture } from "./photoask.js?v=4.14";   /* Camera, Photo library, File */
import { boot as lookBoot, ACCENTS, LK_ALIAS, LK_LAYOUT, NUMOPT, SHADE_MAX, SHEET_LOOKS, SHEET_PROPS, SRCH_ALIGN, TEXTCOLS, TILE_ACTS, TILE_NUM, accent, accentHex, addUserTile, applyTheme, arrowSVG, autoShade, barAlpha, bumpBarAlpha, bumpNum, bumpTile, bumpTileAlpha, bumpTileShade, catHdBg, catHdBrd, catTxt, deleteTile, factoryNums, fillMode, hasNumDefs, lineW, lkAttr, lkGet, lkId, lkLay, lkNumKey, lookSheet, navBar, navSel, numShown, numVal, onAccent, patchTile, pickHex, regHdBg, regHdBrd, regHdTxt, resetNums, saveNumDefs, setAccent, setCatHdBg, setCatHdBrd, setCatTxt, setEPillBg, setEPillBrd, setEPillTxt, setFill, setLS, setLineW, setLk, setLkLay, setNavBar, setNavSel, setRegHdBg, setRegHdBrd, setRegHdTxt, setShade, setSrchAlign, setSrchBar, setTextCol, setTheme, setTileBg, setTileBrd, setTileTxt, setTopBar, setTopTile, setUTileBg, setUTileBrd, setUTileTxt, setWall, setWallPos, themeSwatch, shadeHex, shadeOn, srchAlign, srchBar, textCol, theme, tileBg, tileBgHex, tileBrd, tileBrdHex, tileTxt, tileTxtHex, topBar, topTile, uTileBg, uTileBgHex, uTileBrd, uTileBrdHex, uTileTxt, uTileTxtHex, userTiles, userTilesHTML, wall, wallPos, wireUserTiles, writeTiles, set_lookSheet } from "./look.js?v=4.14";   /* v3.25: the look — see LOOK_APP */
import { boot as lookpageBoot, lookPageHTML, tileLookHTML, wireLookPage } from "./lookpage.js?v=4.14";   /* the Advanced look page (v3.26): its sections' markup and its handlers — see LOOKPAGE_APP */
import * as same from "./same.js?v=4.14";   /* which ingredient names are the same thing; plan.js and smart.js reach it through their APP objects */
import * as alarm from "./alarm.js?v=4.14";   /* v3.78: the kitchen alarm of a recipe timer; plan.js reaches it through PLAN_APP */
import { boot as planBoot, cookFor, setCookFor, COOK_MAX, addServes, planSized, weekKeysOf, planOnce, twiceHTML, wireTwice, planWeekOf, planPhotoRead, ingCatId, planIngNote, planReuseHas, planTimersAwake, planTimersHeld, planTimerTest, planTimerSaid, planFillDays, planSetQuick, planPicBackfill, recipeCourse, planWeekRows, planWeekStatus, planMealSent, planRecipeStats, planWeekKeys, applyServingsScale, ingSort, looksLikeRecipe, mealSlotsOn, planAddRecipeTo, planAddSheet, planApplySaved, planClearWeek, planCommitAdd, planCopyWeek, planData, planDeleteRecipe, planDeleteSaved, planEntries, planImpDish, planImpGo, planImpKeep, planImpPaste, planImport, planIngFromText, planIngNorm, planMoveEntry, planPicOk, planNoteSent, planRemove, planRemoveEntry, planSaveRecipe, planSaveWeek, planShrinkImage, planUpdateEntry, planWeekCount, planWeekSheet, planWeekToList, playPlan, recipeById, recipeScale, refreshPlanDyn, setIngSort, setMealSlots, takeSharedRecipe, weekLabel, weekStart, wirePlanDyn, planExtrasKept, planIsWater, planStepHTML, stepAmtOn, setStepAmt, takePendingRecipe, planSameAnswer, planSameParts, planMins, planSaved, writePlan } from "./plan.js?v=4.14";   /* Plan & recipes (v3.27): the recipe, week and pick sheets, importing a recipe, and the plan's data helpers — see PLAN_APP */
import { boot as recipesBoot, LIB, daySheetHTML, keepPart, libById, libCopy, libGet as ideasGet, libHeld, pageField, readPageHTML, recipeDraft, recipePageHTML, recipesHTML, recipesReset, recipesSlide, recipesColl, batchGet, batchFiles, webOpen, webSay, wireRecipes, recipeAwake, mealPic, socMode, socRows, socSaved, socSheet, socStop, socWipe, socWire, keepGiven, picOf, recipeDrawing } from "./recipes.js?v=4.14";   /* Recipes as a photo wall (v3.68): cards, a recipe's page, Plan on a day and the web search — see RECIPES_APP */
import { boot as changeBoot, changeHTML, wireChange, openMeal, changeClose, changeNow } from "./change.js?v=4.14";   /* one sheet to change something: a planned meal, a dish, a thing to bring */
import { boot as slideBoot, slideRow, slideBusy } from "./slide.js?v=4.14";   /* sliding a row, and holding a planned meal to move it */
import { boot as regsBoot, REG_CAT, REG_LAY, TILE_STY, tileSty, regCat, regLay, regsHTML, regsPlace, regsRest, regsWire, setReg } from "./regs.js?v=4.14";   /* Your regulars and More groceries, at the end of Shop */
import { boot as fillBoot, dinnerFree, fillFree, fillOpen, fillButtonHTML, fillClose, fillIsOpen, fillSheet, wireFill } from "./fill.js?v=4.14";
import { boot as cardsuiBoot, cardEditHTML, cardShowHTML, cardsGet, cardsPut, wireCards } from "./cardsui.js?v=4.14";   /* the membership cards' screens (v3.28): My cards, a card at the till, adding and editing one — see CARDSUI_APP */
import { boot as receiptuiBoot, rcptSheet, wireRcptSheet } from "./receiptui.js?v=4.14";   /* reading a receipt (v3.28): the receipt sheet and its steps — see RECEIPTUI_APP */
import { boot as smartBoot, renderSmart, smartPutRows, smartSheet, wireSmartSheet } from "./smart.js?v=4.14";   /* Smart add (v3.28): the sheet that turns a sentence or a recipe into items — see SMART_APP */
import { boot as homesheetsBoot, spendAll, spendSheetHTML, wireSpend } from "./homesheets.js?v=4.14";   /* an At home sheet (v3.28): what we spend — see HOMESHEETS_APP */
import { moreIn, newKey, shutKey, keyEnd, keyOver, startWith } from "./sharekey.js?v=4.14";   /* the invite link's key and its end */
import { boot as inviteBoot, shareOpen, shareHTML, wireShare, joinOpen, joinHTML, wireJoin, inviteHTML, wireInvite, linkTidy, linkReady } from "./invite.js?v=4.14";   /* Share list, the page an invite opens on, Join with a link — see INVITE_APP */
import { boot as onboardingBoot, onbCardHTML, onbGet, onbSet, onbVisit, onbWhichHTML, onbWhichIds } from "./onboarding.js?v=4.14";   /* the first-time questions (v3.28) — see ONBOARDING_APP */
/* the first-time questions (v3.28) lives in js/onboarding.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
const ONBOARDING_APP = { get sameShop(){ return sameShop; }, get aisleKnown(){ return aisleKnown; }, get shopMapAsk(){ return shopMapAsk; }, get shopList(){ return shopList; }, get STORES(){ return STORES; }, get _onbLater(){ return _onbLater; }, get _onbShopsOpen(){ return _onbShopsOpen; }, set _onbShopsOpen(v){ _onbShopsOpen = v; }, get activeStore(){ return activeStore; }, get amOpen(){ return amOpen; }, get dayKey(){ return dayKey; }, get ensureLocCheck(){ return ensureLocCheck; }, get esc(){ return esc; }, get isRealStore(){ return isRealStore; }, get locState(){ return locState; }, get shopMode(){ return shopMode; }, get state(){ return state; }, get storeById(){ return storeById; }, get storeCoord(){ return storeCoord; }, get storeName(){ return storeName; }, get storeOverride(){ return storeOverride; }, get storeSel(){ return storeSel; }, get t(){ return t; }, get tf(){ return tf; }, get useLoc(){ return useLoc; } };
onboardingBoot(ONBOARDING_APP);
/* an At home sheet (v3.28): what we spend lives in js/homesheets.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
import { boot as occBoot, occClose, occDayHTML, occHTML, occJoin, occMine, occNew, occOpen, occRowsHTML, occSlide, occSync, STAR as OCC_STAR, wireOcc } from "./occasion.js?v=4.14";   /* occasions (v4.11): see OCC_APP */
import { boot as sharingBoot, giveRecipe, shareHTML1, shareIn, shareList, shareLink, shareOff, shareOne, shareSync, shareTake, sharesMine, takeRecipe, wireShare1 } from "./sharing.js?v=4.14";   /* sharing one thing (v4.11): see SHARING_APP */
import { boot as homeBoot, atHome, homeBring, homeCode, homeFit, homeLeaving, homeLeft, homeListen, homeSave, homeSet, listHeld, ownPlan, cacheText } from "./home.js?v=4.14";   /* one home week (v4.11): see HOME_APP */
import { boot as shopsBoot, BIG as SHOP_BIG, askHTML as shopAskHTML, branchHere, branchTitle, mapAsk as shopMapAsk, mapGet as shopMapGet, pickKey, receiptShop, sameShop, shopKey, shopList, shopRec, shopTitle, shopsHTML, shopsOpen, shopsSaved, whereToggle, wireShops } from "./shops.js?v=4.14";   /* your shops (v4.11): see SHOPS_APP */
const SHARING_APP = { get addItem(){ return addGuestItem; }, get app(){ return app; }, get col(){ return col; }, get copyText(){ return copyText; }, get del(){ return del; }, get esc(){ return esc; }, get hasShare(){ return hasShare; }, get inviteHome(){ return inviteHome; }, get listCode(){ return listCode; }, get listenAll(){ return listenAll; }, get markDirty(){ return markDirty; }, get me(){ return me; }, get put(){ return put; }, get read(){ return read; }, get ready(){ return storeReady; }, get ref(){ return ref; }, get render(){ return render; }, get save(){ return save; }, get share(){ return share; }, get showToast(){ return showToast; }, get softRender(){ return softRender; }, get state(){ return state; }, get t(){ return t; }, get tf(){ return tf; }, get uid(){ return myUid; } };
sharingBoot(SHARING_APP);
const OCC_APP = { get PENCIL(){ return EDIT_SVG_18; }, get app(){ return app; }, get cap(){ return cap; }, get closeLists(){ return closeLists; }, get col(){ return col; }, get copyText(){ return copyText; }, get dateLoc(){ return dateLoc; }, get dayKey(){ return dayKey; }, get del(){ return del; }, get drawing(){ return occDrawing; }, get esc(){ return esc; }, get hasShare(){ return hasShare; }, get homePeople(){ return homePeople; }, get listen(){ return listen; }, get listenAll(){ return listenAll; }, get me(){ return me; }, get put(){ return put; }, get ready(){ return storeReady; }, get recipeOf(){ return occRecipe; }, get recipes(){ return occRecipes; }, get recipesReady(){ return ()=>{ ideasGet().then(()=>render()).catch(()=>{}); }; }, get redraw(){ return ()=>softRender(); }, get ref(){ return ref; }, get render(){ return render; }, get share(){ return share; }, get showAction(){ return showAction; }, get showRecipe(){ return r=>{ givenRec=r; render(); }; }, get showToast(){ return showToast; }, get slideRow(){ return slideRow; }, get t(){ return t; }, get tf(){ return tf; }, get toList(){ return occToList; }, get uid(){ return myUid; } };
occBoot(OCC_APP);
const HOME_APP = { get getLists(){ return getLists; }, get listCode(){ return listCode; }, get listen(){ return listen; }, get photoCopy(){ return photoCopy; }, get putField(){ return putField; }, get redraw(){ return ()=>{ applyingRemote=true; renderKeepingAdd(); applyingRemote=false; }; }, get ref(){ return ref; }, get save(){ return save; }, get showToast(){ return showToast; }, get state(){ return state; } };
homeBoot(HOME_APP);
const SHOPS_APP = { get STORES(){ return STORES; }, get activeStore(){ return activeStore; }, get aisleKnown(){ return aisleKnown; }, get app(){ return app; }, get distM(){ return distM; }, get esc(){ return esc; }, get learn(){ return (id, at)=>{ storeLocs[id]={ lat:at.lat, lng:at.lng, n:1 }; try{ localStorage.setItem("ml_storelocs", JSON.stringify(storeLocs)); }catch(e){} pinSaved(id, at, locState.acc); }; }, get locState(){ return locState; }, get onbGet(){ return onbGet; }, get pick(){ return shopSet; }, get pin(){ return (id, at)=>{ if(id!=="home" && at && storeSel!=="auto") shopSet("auto"); pinStoreHere(id, null, at); }; }, get priceMoney(){ return priceMoney; }, get render(){ return render; }, get save(){ return save; }, get setAuto(){ return setAutoShop; }, get shopPrices(){ return shopPriceCount; }, get shopSpent(){ return shopSpentNow; }, get showUndo(){ return showUndo; }, get snapState(){ return snapState; }, get state(){ return state; }, get storeCoord(){ return storeCoord; }, get storeLocs(){ return storeLocs; }, get storeOverride(){ return storeOverride; }, get storeRaw(){ return storeById; }, get storeSel(){ return storeSel; }, get t(){ return t; }, get tf(){ return tf; }, get uid(){ return uid; }, get useLoc(){ return useLoc; } };
shopsBoot(SHOPS_APP, { map:()=>import("./data/shopmap.js?v=4.14"), pickOpen:()=>shopPickOpen(), spendOpen:()=>{ spendOpen=true; spendM=""; render(); }, aisles:id=>{ amShut(); amOpen=id; render(); }, forget:id=>aiResetStore(id) });
const HOMESHEETS_APP = { get shopRec(){ return shopRec; }, get CAT(){ return CAT; }, get app(){ return app; }, get autoShade(){ return autoShade; }, get catIcon(){ return catIcon; }, get catLabel(){ return catLabel; }, get catShown(){ return catShown; }, get dateLoc(){ return dateLoc; }, get dayKey(){ return dayKey; }, get esc(){ return esc; }, get guessCat(){ return guessCat; }, get histLog(){ return histLog; }, get knownEntry(){ return knownEntry; }, get monthKey(){ return monthKey; }, get prevMonth(){ return prevMonth; }, get priceMoney(){ return priceMoney; }, get render(){ return render; }, get renderOnly(){ return renderOnly; }, get save(){ return save; }, get showToast(){ return showToast; }, get spendFromPrices(){ return spendFromPrices; }, get spendM(){ return spendM; }, set spendM(v){ spendM = v; }, get spendMonth(){ return spendMonth; }, get spendMonths(){ return spendMonths; }, get spendOpen(){ return spendOpen; }, set spendOpen(v){ spendOpen = v; }, get state(){ return state; }, get t(){ return t; }, get tf(){ return tf; } };
homesheetsBoot(HOMESHEETS_APP);
const INVITE_APP = { get homeCode(){ return homeCode; }, get shareArrive(){ return shareArrive; }, get shareIn(){ return shareIn; }, get accessKnown(){ return accessKnown; }, get canPaste(){ return canPaste; }, get closeLists(){ return closeLists; }, get copyText(){ return copyText; }, get dateLoc(){ return dateLoc; }, get esc(){ return esc; }, get getLists(){ return getLists; }, get gone(){ return gone; }, get has(){ return has; }, get hasClipboard(){ return hasClipboard; }, get hasShare(){ return hasShare; }, get hold(){ return _hold; }, get invite(){ return _invite; }, set invite(v){ _invite = v; }, get inviteDone(){ return inviteDone; }, get inviteDrop(){ return inviteDrop; }, get isAppleMobile(){ return isAppleMobile; }, get isHomeScreenApp(){ return isHomeScreenApp; }, get listCode(){ return listCode; }, get me(){ return me; }, get myUid(){ return myUid; }, get people(){ return people; }, get put(){ return put; }, get readText(){ return readText; }, get ref(){ return ref; }, get render(){ return render; }, get renderOnly(){ return renderOnly; }, get share(){ return share; }, get showToast(){ return showToast; }, get state(){ return state; }, get storeReady(){ return storeReady; }, get t(){ return t; }, get tf(){ return tf; }, get toPeople(){ return toPeople; }, get tx(){ return tx; } };
inviteBoot(INVITE_APP);
/* Smart add (v3.28): the sheet that turns a sentence or a recipe into items lives in js/smart.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
const SMART_APP = { get planSized(){ return planSized; }, get planWeek(){ return planWeek; }, get same(){ return same; }, get mergeAmt(){ return mergeAmt; }, get smartAsks(){ return smartAsks; }, get planSameAnswer(){ return planSameAnswer; }, get planSameParts(){ return planSameParts; }, get CAT(){ return CAT; }, get WEIGHTS(){ return WEIGHTS; }, get app(){ return app; }, get cap(){ return cap; }, get catIcon(){ return catIcon; }, get catLabel(){ return catLabel; }, get catList(){ return catList; }, get draftMain(){ return draftMain; }, set draftMain(v){ draftMain = v; }, get edShowEnd(){ return edShowEnd; }, get esc(){ return esc; }, get ingSort(){ return ingSort; }, get itemTwin(){ return itemTwin; }, get knownEntry(){ return knownEntry; }, get makeCategory(){ return makeCategory; }, get markDirty(){ return markDirty; }, get planNoteSent(){ return planNoteSent; }, get putItem(){ return putItem; }, get recipeScale(){ return recipeScale; }, get render(){ return render; }, get renderOnly(){ return renderOnly; }, get save(){ return save; }, get setIngSort(){ return setIngSort; }, get showAmt(){ return showAmt; }, get showUndo(){ return showUndo; }, get smartCOpen(){ return smartCOpen; }, set smartCOpen(v){ smartCOpen = v; }, get smartEdit(){ return smartEdit; }, set smartEdit(v){ smartEdit = v; }, get smartError(){ return smartError; }, set smartError(v){ smartError = v; }, get smartFromPhoto(){ return smartFromPhoto; }, set smartFromPhoto(v){ smartFromPhoto = v; }, get smartItems(){ return smartItems; }, set smartItems(v){ smartItems = v; }, get smartLoading(){ return smartLoading; }, get smartOpen(){ return smartOpen; }, set smartOpen(v){ smartOpen = v; }, get smartServings(){ return smartServings; }, set smartServings(v){ smartServings = v; }, get smartStep(){ return smartStep; }, get smartTitle(){ return smartTitle; }, set smartTitle(v){ smartTitle = v; }, get smartWOpen(){ return smartWOpen; }, set smartWOpen(v){ smartWOpen = v; }, get snapState(){ return snapState; }, get state(){ return state; }, get t(){ return t; }, get tf(){ return tf; }, get wCounters(){ return wCounters; }, get wStep(){ return wStep; }, get smartTo(){ return smartTo; }, set smartTo(v){ smartTo = v; }, get smartListChoices(){ return smartListChoices; }, get addToOtherList(){ return addToOtherList; }, get listCode(){ return listCode; } };
smartBoot(SMART_APP);
/* reading a receipt (v3.28): the receipt sheet and its steps lives in js/receiptui.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
const RECEIPTUI_APP = { get receiptShop(){ return receiptShop; }, get sameShop(){ return sameShop; }, get pickKey(){ return pickKey; }, get CAMERA_SVG(){ return CAMERA_SVG; }, get CHAINS(){ return CHAINS; }, get SPEND_MAX(){ return SPEND_MAX; }, get _auth(){ return _auth; }, get app(){ return app; }, get chainOfStore(){ return chainOfStore; }, get db(){ return db; }, get discountSeen(){ return discountSeen; }, get esc(){ return esc; }, get markDirty(){ return markDirty; }, get me(){ return me; }, get memb(){ return memb; }, get membMark(){ return membMark; }, get monthName(){ return monthName; }, get noteKey(){ return noteKey; }, get priceAmt(){ return priceAmt; }, get priceKey(){ return priceKey; }, get priceMoney(){ return priceMoney; }, get priceRecord(){ return priceRecord; }, get put(){ return put; }, get rcMatchItem(){ return rcMatchItem; }, get rcSavedStores(){ return rcSavedStores; }, get rcpt(){ return rcpt; }, set rcpt(v){ rcpt = v; }, get rcptNudgeClear(){ return rcptNudgeClear; }, get ref(){ return ref; }, get render(){ return render; }, get renderOnly(){ return renderOnly; }, get save(){ return save; }, get shareChain(){ return shareChain; }, get shareEmailAcct(){ return shareEmailAcct; }, get sharePxOn(){ return sharePxOn; }, get sharedKey(){ return sharedKey; }, get showUndo(){ return showUndo; }, get snapState(){ return snapState; }, get spendEntry(){ return spendEntry; }, get spendLog(){ return spendLog; }, get state(){ return state; }, get t(){ return t; }, get tf(){ return tf; }, get uid(){ return uid; } };
receiptuiBoot(RECEIPTUI_APP);
/* the membership cards' screens (v3.28): My cards, a card at the till, adding and editing one lives in js/cardsui.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
const CARDSUI_APP = { get cardPhKept(){ return cardPhKept; }, get tenRows(){ return tenRows; }, get CAMERA_SVG(){ return CAMERA_SVG; }, get CARD_MAX(){ return CARD_MAX; }, get NEXT_SVG(){ return NEXT_SVG; }, get PENCIL_SVG(){ return PENCIL_SVG; }, get PREV_SVG(){ return PREV_SVG; }, get _cardPh(){ return _cardPh; }, get _cardPhOk(){ return _cardPhOk; }, get _cardPhReady(){ return _cardPhReady; }, get activeStore(){ return activeStore; }, get apiFetch(){ return apiFetch; }, get app(){ return app; }, get barcodeSupported(){ return barcodeSupported; }, get cardBrand(){ return cardBrand; }, get cardChain(){ return cardChain; }, get cardChainOf(){ return cardChainOf; }, get cardCopyPut(){ return cardCopyPut; }, get cardDbDo(){ return cardDbDo; }, get cardEdit(){ return cardEdit; }, set cardEdit(v){ cardEdit = v; }, get cardHere(){ return cardHere; }, get cardMove(){ return cardMove; }, get cardNumFmt(){ return cardNumFmt; }, get cardPhStore(){ return cardPhStore; }, get cardRead(){ return cardRead; }, set cardRead(v){ cardRead = v; }, get cardRoom(){ return cardRoom; }, get cardShow(){ return cardShow; }, set cardShow(v){ cardShow = v; }, get cardsParse(){ return cardsParse; }, get chainOfStore(){ return chainOfStore; }, get code128SVG(){ return code128SVG; }, get detectBarcodes(){ return detectBarcodes; }, get esc(){ return esc; }, get longFired(){ return longFired; }, get noCardGet(){ return noCardGet; }, get pickFile(){ return pickFile; }, get planShrinkImage(){ return planShrinkImage; }, get pressCancel(){ return pressCancel; }, get pressStart(){ return pressStart; }, get rcSavedStores(){ return rcSavedStores; }, get render(){ return render; }, get renderOnly(){ return renderOnly; }, get showToast(){ return showToast; }, get t(){ return t; }, get tf(){ return tf; }, get tileDragEnd(){ return tileDragEnd; }, get tileDragMove(){ return tileDragMove; }, get tileDragStart(){ return tileDragStart; } };
cardsuiBoot(CARDSUI_APP);
/* Plan & recipes (v3.27): the recipe, week and pick sheets, importing a recipe, and the plan's data helpers lives in js/plan.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
const PLAN_APP = { get planSwapEnd(){ return planSwapEnd; }, get dinnerAfter(){ return dinnerAfter; }, get planPickFor(){ return planPickFor; }, get catIcon(){ return catIcon; }, get catFixOf(){ return catFixOf; }, get catFixSet(){ return catFixSet; }, get keepPart(){ return keepPart; }, get CART_SVG(){ return CART_SVG; }, get recSaved(){ return socSaved; }, get unitsMode(){ return unitsMode; }, get same(){ return same; }, get sameAns(){ return sameAns; }, set sameAns(v){ sameAns = v; try{ localStorage.setItem("ml_merge_same", JSON.stringify(v)); }catch(e){} }, get smartAsks(){ return smartAsks; }, set smartAsks(v){ smartAsks = v; }, get alarm(){ return alarm; }, get syncWakeLock(){ return syncWakeLock; }, get photoOk(){ return photoOk; }, get softRender(){ return softRender; }, get photoKeep(){ return photoKeep; }, get photoOff(){ return !PHOTOS_ON || _photoNo; }, get showToast(){ return showToast; }, get vibrate(){ return vibrate; }, get BROOM_SVG(){ return BROOM_SVG; }, get SLOT_LABEL(){ return SLOT_LABEL; }, get CAMERA_SVG(){ return CAMERA_SVG; }, get MIC_SVG(){ return MIC_SVG; }, get CAT(){ return CAT; }, get COURSES(){ return COURSES; }, get DAY_MS(){ return DAY_MS; }, get GLOBE_SVG(){ return GLOBE_SVG; }, get IMAGE_SVG(){ return IMAGE_SVG; }, get LINK_SVG(){ return LINK_SVG; }, get MEAL_SLOTS(){ return MEAL_SLOTS; }, get NOTE_SVG(){ return NOTE_SVG; }, get PASTE_SVG(){ return PASTE_SVG; }, get SAVE_SVG(){ return SAVE_SVG; }, get SEARCH_SVG(){ return SEARCH_SVG; }, get UNIT_TABLE(){ return UNIT_TABLE; }, get __ac(){ return __ac; }, set __ac(v){ __ac = v; }, get _peSeq(){ return _peSeq; }, set _peSeq(v){ _peSeq = v; }, get addMatches(){ return addMatches; }, get apiFetch(){ return apiFetch; }, get baKey(){ return baKey; }, get cap(){ return cap; }, get catEdge(){ return catEdge; }, get catLabel(){ return catLabel; }, get catList(){ return catList; }, get dateLoc(){ return dateLoc; }, get dayKey(){ return dayKey; }, get esc(){ return esc; }, get fillMode(){ return fillMode; }, get fullStyle(){ return fullStyle; }, get histLog(){ return histLog; }, get itemEmoji(){ return itemEmoji; }, get itemIcon(){ return itemIcon; }, get knownEntry(){ return knownEntry; }, get listsOpen(){ return listsOpen; }, set listsOpen(v){ listsOpen = v; }, get markHave(){ return markHave; }, get me(){ return me; }, get mergeAmt(){ return mergeAmt; }, get metaCol(){ return metaCol; }, get newCat(){ return newCat; }, get optOpen(){ return optOpen; }, set optOpen(v){ optOpen = v; }, get params(){ return params; }, get planAdd(){ return planAdd; }, set planAdd(v){ planAdd = v; }, get planPick(){ return planPick; }, get planWeek(){ return planWeek; }, set planWeek(v){ planWeek = v; }, get planWeekOpen(){ return planWeekOpen; }, get quickEdit(){ return quickEdit; }, get readableOn(){ return readableOn; }, get render(){ return render; }, get renderSmart(){ return renderSmart; }, get save(){ return save; }, get scaleAmt(){ return scaleAmt; }, get showAmt(){ return showAmt; }, get smartCOpen(){ return smartCOpen; }, set smartCOpen(v){ smartCOpen = v; }, get smartEdit(){ return smartEdit; }, set smartEdit(v){ smartEdit = v; }, get smartError(){ return smartError; }, set smartError(v){ smartError = v; }, get smartItems(){ return smartItems; }, set smartItems(v){ smartItems = v; }, get smartLoading(){ return smartLoading; }, set smartLoading(v){ smartLoading = v; }, get smartOpen(){ return smartOpen; }, set smartOpen(v){ smartOpen = v; }, get smartServings(){ return smartServings; }, set smartServings(v){ smartServings = v; }, get smartTitle(){ return smartTitle; }, set smartTitle(v){ smartTitle = v; }, get smartWOpen(){ return smartWOpen; }, set smartWOpen(v){ smartWOpen = v; }, get soundOn(){ return soundOn; }, get state(){ return state; }, get t(){ return t; }, get tf(){ return tf; }, get tileGroundHex(){ return tileGroundHex; }, get view(){ return view; }, set view(v){ view = v; } };
planBoot(PLAN_APP);
const CHANGE_APP = { get app(){ return app; }, get t(){ return t; }, get tf(){ return tf; }, get esc(){ return esc; }, get cap(){ return cap; }, get render(){ return render; }, get snapState(){ return snapState; }, get showUndo(){ return showUndo; }, get dateLoc(){ return dateLoc; }, get dayKey(){ return dayKey; }, get planWeek(){ return planWeek; }, get SLOT_LABEL(){ return SLOT_LABEL; }, get PENCIL(){ return PENCIL_SVG(14); }, get TRASH(){ return TRASH_SVG(17); } };
changeBoot(CHANGE_APP, { libById, mealPic:(r, e)=>mealPic(r, foodPic(e)), openMealRecipe:(day, id)=>{ planPick={ day, id }; render(); }, swapMeal, mealToList:(day, id)=>slideDo("add", day+"|"+id, true) });
/* Recipes (v3.68): the photo wall, a recipe's page, Plan on a day and the web search live in js/recipes.js; this is the app's side it reaches through */
const RECIPES_APP = { get shareRecipe(){ return shareRecipe; }, get planSwap(){ return planSwap; }, get planSwapEnd(){ return planSwapEnd; }, get vibrate(){ return vibrate; }, get undoLast(){ return undoLast; }, undoCount:()=>undoSeq, get planSeq(){ return planSeq; }, get dinnerAfter(){ return dinnerAfter; }, get slideDo(){ return slideDo; }, get webCount(){ return webCount; }, get canSplit(){ return canSplit; }, get col(){ return col; }, get ref(){ return ref; }, get listenAll(){ return listenAll; }, get put(){ return put; }, get del(){ return del; }, get tally(){ return tally; }, get many(){ return many; }, get steps(){ return steps; }, get now(){ return srvNow; }, get top(){ return topOf; }, get few(){ return few; }, get read(){ return readRec; }, get myUid(){ return myUid; }, get me(){ return me; }, get listCode(){ return listCode; }, get accessInfo(){ return accessInfo; }, get pickFile(){ return pickFile; }, get plusOn(){ return plusOn; }, get recipeCols(){ return recipeCols; }, get isPicture(){ return isPicture; }, get screenKept(){ return screenKept; }, get pressStart(){ return pressStart; }, get pressCancel(){ return pressCancel; }, get longFired(){ return longFired; }, get COURSES(){ return COURSES; }, get MEAL_SLOTS(){ return MEAL_SLOTS; }, get DAY_MS(){ return DAY_MS; }, get GLOBE_SVG(){ return GLOBE_SVG; }, get SEARCH_SVG(){ return SEARCH_SVG; }, get LINK_SVG(){ return LINK_SVG; }, get PASTE_SVG(){ return PASTE_SVG; }, get apiFetch(){ return apiFetch; }, get app(){ return app; }, get cap(){ return cap; }, get dateLoc(){ return dateLoc; }, get dayKey(){ return dayKey; }, get drawKey(){ return drawKey; }, get esc(){ return esc; }, get illSVG(){ return illSVG; }, get newPlanAdd(){ return newPlanAdd; }, get photoGet(){ return photoGet; }, get planForDay(){ return planForDay; }, set planForDay(v){ planForDay = v; }, get planPickDone(){ return planPickDone; }, get planView(){ return planView; }, get planWeek(){ return planWeek; }, get render(){ return render; }, get showAction(){ return showAction; }, get showUndo(){ return showUndo; }, get snapState(){ return snapState; }, get softRender(){ return softRender; }, get t(){ return t; }, get tf(){ return tf; }, get editRecipe(){ return editRecipe; }, get shareWords(){ return shareWords; }, get feedback(){ return feedback; }, get showAmt(){ return showAmt; }, get showToast(){ return showToast; }, set planView(v){ planView = v; }, get recipeToList(){ return recipeToList; }, get planPick(){ return planPick; }, set planPick(v){ planPick = v; }, get planAdd(){ return planAdd; }, set planAdd(v){ planAdd = v; }, set shareInOpen(v){ shareInOpen = v; } };
recipesBoot(RECIPES_APP);
/* Fill my week (v3.67): choosing a week of dinners and its sheet live in js/fill.js; this is the app's side it reaches through */
const FILL_APP = { get LIB(){ return LIB; }, get app(){ return app; }, get dateLoc(){ return dateLoc; }, get dayKey(){ return dayKey; }, get esc(){ return esc; }, get libById(){ return libById; }, get libCopy(){ return libCopy; }, get libGet(){ return ideasGet; }, get libMine(){ return libHeld; }, get mealSlotsOn(){ return mealSlotsOn; }, get planData(){ return planData; }, get planFillDays(){ return planFillDays; }, get planSetQuick(){ return planSetQuick; }, get planWeek(){ return planWeek; }, get planWeekKeys(){ return planWeekKeys; }, get playPlan(){ return playPlan; }, get recipeById(){ return recipeById; }, get recipeCourse(){ return recipeCourse; }, get render(){ return render; }, get renderOnly(){ return renderOnly; }, get showUndo(){ return showUndo; }, get snapState(){ return snapState; }, get t(){ return t; }, get tf(){ return tf; }, get weekLabel(){ return weekLabel; } };
fillBoot(FILL_APP);
/* Your regulars and More groceries live in js/regs.js; this is the app's side they reach through */
const REGS_APP = { t, tf, get state(){ return state; }, get esc(){ return esc; }, get catList(){ return catList; }, get catShown(){ return catShown; }, get catLabel(){ return catLabel; }, get appLang(){ return appLang; }, get itemIcon(){ return itemIcon; }, get photoTile(){ return photoTile; }, get noteLine(){ return noteLine; }, get noteKey(){ return noteKey; }, get amtText(){ return amtText; }, get cap(){ return cap; }, get tileName(){ return tileName; }, get regSortCmp(){ return regSortCmp; }, get oldRegulars(){ return oldRegulars; }, get collapse(){ return collapse; }, catText:c=>onAccent(c), catMark:c=>catIcon(c, 21), catMarkSure:c=>catIconSure(c, 21), render:()=>render(), moreOn, foldMore:on=>{ collapse.more=on; localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); }, moreKeep };
/* a row that slides on Week and in the Recipes list, and a meal held to move it, live in js/slide.js; what each button does is slideDo and slideMove below */
const SLIDE_APP = { t, tf, get app(){ return app; }, get dateLoc(){ return dateLoc; }, get CART_SVG(){ return CART_SVG; }, get CAL_NAV_SVG(){ return CAL_NAV_SVG; }, vibrate, render:()=>render(), slideDo:(a, k)=>slideDo(a, k), slideMove:(f, id, d)=>slideMove(f, id, d) };

/* Firebase config is set at the very top of index.html (window.FIREBASE_CONFIG) — v2.19: not this file, since the app moved here.
   v3.05: a Vercel preview gets the preview project (js/env.js). */
const IS_PREVIEW = (()=>{ try{ return isPreviewHost(location.hostname); }catch(e){ return false; } })();
const firebaseConfig = firebaseConfigFor(IS_PREVIEW ? location.hostname : "", window.FIREBASE_CONFIG || { apiKey:"REPLACE_ME" });
const APP_VERSION = "v4.14";
window.__mlVersion = APP_VERSION;   // v2.15: for the crash reporter at the top of the file, which runs before this module

/* ═══ PHOTOS (v2.96, Option B — removable: see js/photos.js) ═══ */
/* A small photo on an item, kept as its own record lists/{code}/photos/{pid}; the item and the Regular carry only ph. Everything
   photo-specific is here and in js/photos.js. TO REMOVE (e.g. when the App Store app stores photos its own way): delete this
   block, the photos.js import, js/photos.js and its sw.js PRECACHE entry, the .pphoto / .edphoto / #photoView rules in app.css,
   and replace each hook below by "" (each is harmless with PHOTOS_ON = false, so turning it off first is safe):
     - tile builder:  `photoTile(i) ||` before the item tile's emS; regPill: `photoTile(selected && it && it.ph ? it : entry) ||`
     - Edit item sheet: `${photoSecHTML(editing)}` after the Note cell; `photoWire(app);` in the sheet's wiring
     - field copies of `ph` (an inert string when this is off): moveToBuyAgain, sweep, addFromRegular, restore, applyEdit,
       regularFrom, saveEverywhere, saveBA, removeEditing, commitAddSheet, planRemove, mergeCluster, restoreEditingToList */
const PHOTOS_ON = true;
var photoCache = new Map();   // pid → { d } | "gone" | "loading". var: a render at boot may reach it
var _photoOff = new Map(), _photoRenderT = null, photoBusy = null;   // photoBusy: { id, err, why } while the Edit item sheet saves one
function photoRender(){ clearTimeout(_photoRenderT); _photoRenderT = setTimeout(()=>softRender(), 50); }   /* v2.97: never under someone typing */   // debounced, as sharedFetch: never one render per photo
function photoGet(pid){ if(!PHOTOS_ON || !pid || typeof pid !== "string") return null;
  const c = photoCache.get(pid); if(c) return c;
  if(!storeReady() || !listCode) return null;
  photoCache.set(pid, "loading");
  const tm = setTimeout(()=>{ if(photoCache.get(pid) === "loading"){ photoCache.delete(pid); const off=_photoOff.get(pid); _photoOff.delete(pid); try{ if(off) off(); }catch(e){} } }, 15000);   // the wait ends; a later render asks again
  const home = homeCode(), at = c => { _photoOff.set(pid, listen(ref("lists", c, "photos", pid), s=>{ clearTimeout(tm);
      const d = (s && s.exists && s.exists()) ? (s.data() || {}) : null; if(!d && c!==home){ try{ at(home); }catch(e){} return; }   // v4.11: a recipe's picture is with the home list
      photoCache.set(pid, (d && !d.gone && typeof d.d === "string") ? { d:d.d } : "gone"); photoRender(); },
    ()=>{ clearTimeout(tm); photoCache.set(pid, "gone"); photoRender(); })); }; try{ at(listCode); }
  catch(e){ clearTimeout(tm); photoCache.set(pid, "gone"); }
  return photoCache.get(pid); }
function photoHTML(pid, cls){ const c = photoGet(pid); if(!c || typeof c !== "object") return "";
  return `<img class="${cls||""}" src="${esc(c.d)}" alt="${t("Photo")}">`; }
/* the tile's drawing or emoji, replaced by the photo once it has arrived. Item icons Off (v2.91) hides photos too. The box is fixed in CSS. */
function photoTile(it){ if(!PHOTOS_ON || !it || !it.ph || !itemEmojiOn()) return "";
  const h = photoHTML(it.ph, "pphoto-img"); return h ? `<span class="pemoji pphoto" aria-hidden="true">${h}</span>` : ""; }
function photoDims(d){ return new Promise(res=>{ const im = new Image(); im.onload=()=>res({ w:im.naturalWidth, h:im.naturalHeight }); im.onerror=()=>res({ w:0, h:0 }); im.src = d; }); }
function photoErrWords(e){ const c = String((e && (e.code || e.message)) || ""); return /permission/i.test(c) ? "denied" : c.slice(0, 80); }
async function photoTake(item, fromCamera){ if(!PHOTOS_ON || !item) return;
  const file = await pickFile({ accept:"image/*", capture: fromCamera ? "environment" : undefined }); if(!file) return;
  const id = item.id; photoBusy = { id, err:"", why:"" }; render(); if(addOpen) refreshAddBody();   // v3.36: the + sheet shows it too
  try{
    let d = await planShrinkImage(file, PHOTO_MAX_PX, PHOTO_QUALITY);
    if(!photoOk(d)) d = await planShrinkImage(file, 360, PHOTO_QUALITY);   // once, smaller
    if(!photoOk(d)) throw Object.assign(new Error("too big"), { code:"too-big" });
    const { w, h } = await photoDims(d);
    const pid = newPhotoId(n=>crypto.getRandomValues(new Uint8Array(n)));
    const r = ref("lists", listCode, "photos", pid); if(!r) throw new Error("offline");
    await Promise.race([ put(r, photoRecord(d, w, h, me || "", Date.now())), new Promise((_, rej)=>setTimeout(()=>rej(new Error("timeout")), 20000)) ]);
    photoCache.set(pid, { d });
    const it = state.items.find(i=>i.id===id);
    if(it){ const old = it.ph; it.ph = pid; markDirty(id); if(old && old !== pid) put(ref("lists", listCode, "photos", old), photoGone(Date.now())).catch(()=>{}); }
    if(editing && editing.id === id) editing.ph = pid;
    photoBusy = null; save(); render(); if(addOpen) refreshAddBody();
  }catch(e){ const w = photoErrWords(e);
    photoBusy = { id, err: w === "denied" ? t("Photos need the updated database rules — see Settings › Help.") : (w === "too-big" ? t("That photo is too big, even made smaller.") : t("Couldn't save the photo.")), why: (w === "denied" || w === "too-big") ? "" : w };
    render(); if(addOpen) refreshAddBody(); } }
/* v3.68: a recipe's bigger picture, kept the same way (its own record; the recipe carries ph). "" when it can't be kept: the recipe
   then shows its small one. denied: this list's rules don't take photos yet, so nothing more is tried this visit. */
var _photoNo = false;
async function photoKeep(dataUrl){ if(!PHOTOS_ON || _photoNo || !photoOk(dataUrl) || !storeReady() || !listCode) return "";
  try{ const { w, h } = await photoDims(dataUrl), pid = newPhotoId(n=>crypto.getRandomValues(new Uint8Array(n)));
    const r = ref("lists", homeCode(), "photos", pid); if(!r) return "";
    await Promise.race([ put(r, photoRecord(dataUrl, w, h, me || "", Date.now())), new Promise((_, rej)=>setTimeout(()=>rej(new Error("timeout")), 20000)) ]);
    photoCache.set(pid, { d:dataUrl }); return pid;
  }catch(e){ if(photoErrWords(e)==="denied") _photoNo = true; return ""; } }
async function photoCopy(from, to, pid){ try{ const d = await read(ref("lists", from, "photos", pid)); if(d && !d.gone) await put(ref("lists", to, "photos", pid), d); }catch(e){} }   // v4.11: js/home.js
function photoRemove(item){ if(!PHOTOS_ON || !item || !item.ph) return; const pid = item.ph;
  try{ const r = ref("lists", listCode, "photos", pid); if(r) put(r, photoGone(Date.now())).catch(()=>{}); }catch(e){}
  photoCache.set(pid, "gone");
  const it = state.items.find(i=>i.id===item.id); if(it){ delete it.ph; markDirty(it.id); }
  if(editing && editing.id === item.id) delete editing.ph;
  photoBusy = null; save(); render(); if(addOpen) refreshAddBody(); }
function photoView(pid){ const c = photoGet(pid); if(!c || typeof c !== "object") return;
  const old = document.getElementById("photoView"); if(old) old.remove();
  const v = document.createElement("div"); v.id = "photoView"; v.setAttribute("role", "dialog"); v.setAttribute("aria-label", t("Photo"));
  v.innerHTML = `<button class="pv-x" aria-label="${t("Close")}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><img src="${esc(c.d)}" alt="${t("Photo")}">`;
  v.onclick = ()=>v.remove(); document.body.appendChild(v); }
/* the Edit item sheet's Photo row (list items only; a Regular keeps the photo its item had) */
function photoSecHTML(ed){ if(!PHOTOS_ON || !ed || ed.kind !== "item") return "";
  const b = photoBusy && photoBusy.id === ed.id ? photoBusy : null;
  const st = b && !b.err ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${t("Saving the photo…")}</div>`
    : b && b.err ? `<div class="hint" role="status" style="text-align:left;margin:6px 2px 0">${esc(b.err)}${b.why ? ` ${t("Reason:")} ${esc(b.why)}` : ""}</div>` : "";
  const th = ed.ph ? photoHTML(ed.ph, "edphoto-img") : "";
  const btns = ed.ph
    ? `${th ? `<button class="edphoto-th" data-ph-view aria-label="${t("Photo")}">${th}</button>` : ""}<button class="catchip" data-ph-take="1">${t("Replace")}</button><button class="catchip" data-ph-rm>${t("Remove")}</button>`
    : `<button class="catchip" data-ph-take="1">${CAMERA_SVG(15)} ${t("Take a photo")}</button><button class="catchip" data-ph-take="0">${t("Choose a photo")}</button>`;
  return `<div class="edcell" data-row="photo"><div class="editsec edrow"><span class="editsec-l">${t("Photo")}</span><span class="edphoto">${btns}</span></div>${st}</div>`; }
function photoWire(root){ if(!PHOTOS_ON || !root || !editing || editing.kind !== "item") return;
  root.querySelectorAll("[data-ph-take]").forEach(b=>b.onclick=()=>photoTake(editing, b.dataset.phTake === "1"));
  root.querySelectorAll("[data-ph-rm]").forEach(b=>b.onclick=()=>photoRemove(editing));
  root.querySelectorAll("[data-ph-view]").forEach(b=>b.onclick=()=>photoView(editing.ph)); }
/* ═══ END PHOTOS ═══ */
window.__mlPageName = ()=>{ try{ return ["plan","shop","settings"][curPageIdx()]||""; }catch(e){ return ""; } };
const APP_BUILD_DATE = (()=>{ try{ const d=new Date(document.lastModified); if(isNaN(d.getTime())) return "";
  const p=n=>String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}catch(e){ return ""; } })();

/* v1.94: recipes are written in whatever the writer's kitchen uses. This converts what is SHOWN,
   never what is stored — so turning the setting off puts every amount back exactly as the recipe
   gave it, and nothing is lost in a round trip. Anything it cannot parse ("a pinch", "2 cloves")
   passes straight through: a guess would be worse than leaving it alone. */
/* v2.43 (architecture review L17): UNIT_TABLE, parseNum, roundAmt, NEUTRAL_UNITS, scaleAmt and mergeAmt live in js/amounts.js */
function unitsMode(){ try{ const v=localStorage.getItem("ml_units"); return (v==="metric"||v==="imperial") ? v : "off"; }catch(e){ return "off"; } }
function setUnitsMode(m){ try{ localStorage.setItem("ml_units", m); }catch(e){} render(); }
function showAmt(w){
  const mode=unitsMode(), s=pickAmt(w, mode); if(!s || mode==="off") return s;   // v3.98: of an amount in two systems, the one that fits
  const u=readAmt(s); if(!u) return s;
  if(u.spoon) return s;             // v1.97: spoons are left exactly as written
  if(mode==="metric" && u.metric) return s;         // already the way they want it
  if(mode==="imperial" && !u.metric) return s;
  if(u.g!==undefined){
    const g=u.g;
    if(mode==="metric") return g>=1000 ? roundAmt(g/1000)+" kg" : roundAmt(g)+" g";
    const oz=g/28.3495; return oz>=16 ? roundAmt(oz/16)+" lb" : roundAmt(oz)+" oz";
  }
  const ml=u.ml;
  if(mode==="metric") return ml>=1000 ? roundAmt(ml/1000)+" l" : roundAmt(ml)+" ml";
  if(ml>=473.176){ const p=roundAmt(ml/473.176); return p+(p==="1"?" pint":" pints"); }
  return roundAmt(ml/29.5735)+" fl oz";
}

/* v3.47: nothing applies a look at boot any more — the v1.63 start slot overrode a style picked on this phone at every cold
   start. APP_EXCLUDE_BOOT is kept in step with APP_EXCLUDE (declared far below) so the two lists stay one rule; the suites
   check both. */
/* v2.00: ml_optcoll joins the list. Which Settings sections you have folded is not a LOOK — and
   since v2.00 gives five of them a folded default, a slot that wiped the key would silently re-fold
   them under someone who had opened them, with no way to tell why. Found by a suite that applies a
   slot and then reaches for a colour control. */
/* v2.71: was this phone fresh when the app opened — no look of its own yet? Read here, before boot writes ml_theme (it always
   does, ≈ line 680) or the slot migration writes ml_appmig163. Both absent = never opened here before (or after "Forget this
   phone" / a reinstall), so the account's settings may be applied silently. var: read by acctSync at any time. */
/* A first launch reloads once on its own (the v1.63 slot migration) before sign-in, so the answer is kept for the session. */
var _prefsFresh = (()=>{ try{ if(sessionStorage.getItem("ml_prefsfresh") === "1") return true;
  const f = !localStorage.getItem("ml_theme") && !localStorage.getItem("ml_appmig163"); if(f) sessionStorage.setItem("ml_prefsfresh", "1"); return f; }catch(e){ return false; } })();
const APP_EXCLUDE_BOOT = /^(ml_cache_|ml_collapse_|ml_hist_|ml_ai|ml_predict|ml_purch|ml_store|ml_atstore|ml_merge_|ml_lists$|ml_webcount$|ml_lastlist$|ml_lastview[23t]?$|ml_home$|ml_homedirty$|ml_me$|ml_shop$|ml_kbh$|ml_app|ml_numdef$|ml_units$|ml_optcoll$|ml_mealslots$|ml_stepamt$|ml_cookfor$|ml_recopen$|ml_recsort$|ml_ingsort$|ml_rcptday$|ml_rptday$|ml_crashday$|ml_dbwin$|ml_installhint$|ml_snap_|ml_wakelock$|ml_rcptnudge$|ml_rcptask$|ml_tenhide$|ml_cmphide$|ml_sayshop$|ml_lookseen$|ml_aisleday$|ml_cards$|ml_lastcart$|ml_cardnudge$|ml_cardask$|ml_stucklog$|ml_cardview$|ml_signinemail$|ml_lang$|ml_sharepx$|ml_onb$|ml_gonelists$|ml_micdenied$|ml_nosmall$|ml_lastoutside$|ml_siriSmart$|ml_prefsseen$|ml_nocard$|ml_notesg$|ml_regnow$|ml_ideas$|ml_ideashide$|ml_feed$|ml_tester$|ml_locpick$|ml_lookall$|ml_mystyle$|ml_mystyles$|ml_myown$|ml_noextras$|ml_stylelib$|ml_jk_|ml_ki_|ml_srvbak_|ml_fly$|ml_fillrules$|ml_sites$|ml_recby$|ml_talkrec$|ml_rectry$|ml_trip$|ml_soc|ml_addside$|ml_addorder[23]?$|ml_addlast[23]?$|ml_addslid$|ml_addfront[23]?$|ml_sorts$|ml_sound$|ml_smart$|ml_useloc$|ml_histgroup$)/;

const MEAT_ORDER = ["beef","lamb","chicken","seafood","other"];
function meatSub(name){ const n=name.toLowerCase(); for(const s of MEAT_SUBS){ if(s.words.some(w=>n.includes(w))) return s.id; } return "other"; }

/* A16 remember the full entry (category AND subcategory), not just the category,
   so re-typing a cleared item puts it back exactly where it lived before */
/* v2.33: the category a new item gets on a list that uses the thirteen. What the app knows (the dictionary, the AI readers,
   receipts, restock history) speaks the nine; this puts it in the thirteen — by the item's aisle type first, so bread lands
   in Bakery and ham in Deli rather than all in "Fresh". On a list with the nine, or for a category the list has, it changes
   nothing. Only ever used as an item is ADDED — a stored category is never rewritten (the v2.17 rule). */
function newCat(cat, name){ const cs=catList(), fixed=catFixOf(name); if(fixed) return fixed;
  if(!cs.some(c=>c.id==="pantry")){ if(cat && cat!=="others") return cat;   // the nine: v4.11, a name that nothing knew no longer stays under Others when its aisle says where it goes
    const y=aisleTypeOf(name||""), z=y==="produce" ? (isFruit(name) ? "fruit" : "vegetable") : TYPE_CAT9[y]; return z && cs.some(c=>c.id===z) ? z : cat; }
  const have=new Set(cs.map(c=>c.id)), t=aisleTypeOf(name||""), m=TYPE_CAT13[t];
  /* where the shop shelves it beats what it is: ham is at the deli, frozen chicken in Frozen — so an aisle type that
     names one of the thirteen's own (not shared with the nine) wins over a shared category like Meat */
  if(m && have.has(m) && !DEFAULT_CATS.some(c=>c.id===m)) return m;
  if(cat && cat!=="others" && cat!=="fruit" && cat!=="vegetable" && have.has(cat)) return cat;
  if(t==="produce") return (cat==="fruit" || cat==="vegetable") ? cat : isFruit(name) && have.has("fruit") ? "fruit" : "vegetable";
  if(cat==="fruit" || cat==="vegetable") return cat;
  if(m && have.has(m)) return m;
  const o=OLD_CAT13[cat]; if(o && have.has(o)) return o;
  return (cat && have.has(cat)) ? cat : (have.has("others") ? "others" : cat); }
/* v4.11 (O: "is there a way to help with that … inaccurate categorization?"; from the mock-up: "it stays there in every recipe and on Shop, for everyone on your list"): a category a person
   gave an ingredient by hand. It wins over what the app thinks, wherever a name gets its category (newCat, ingCatId). Kept in the list's `aisle` field, beside what the shops have
   taught it, under a key no shop has: the database's rules allow no new field, and a phone on an older version keeps what it doesn't know there. "" takes one back. */
const CATFIX = "@cat", CATFIX_MAX = 600;
function catFixKey(name){ return String(name||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’‘`]/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/([^s])s$/,"$1").slice(0, 80); }
function catFixAll(){ const m = state.aisle && state.aisle[CATFIX]; return (m && m.n && typeof m.n==="object") ? m.n : {}; }
function catFixOf(name){ const all = catFixAll(), k = catFixKey(name), c = k && Object.prototype.hasOwnProperty.call(all, k) ? all[k] : ""; return c && catList().some(x=>x.id===c) ? c : ""; }
function catFixKeep(name, cat){ const k = catFixKey(name); if(!k) return; const n = Object.assign({}, catFixAll()); delete n[k]; n[k] = cat;   // the newest last, so the oldest go when there are very many
  const ks = Object.keys(n); while(ks.length > CATFIX_MAX) delete n[ks.shift()]; state.aisle = Object.assign({}, state.aisle||{}, { [CATFIX]:{ n } }); }
/* the same name on the list and in Regulars goes with it */
function catFixSet(name, cat){ const prev = snapState(), k = catFixKey(name), now = Date.now(); if(!k) return; catFixKeep(name, cat);
  (state.items||[]).forEach(i=>{ if(i && i.cat!==cat && catFixKey(i.name)===k){ i.cat = cat; i.sub = null; i.ts = now; markDirty(i.id); } });
  (state.buyAgain||[]).forEach(b=>{ if(!b || b.cat===cat || catFixKey(b.name)!==k || state.buyAgain.some(x=>x!==b && x.cat===cat && baKey(Object.assign({}, b, { cat }))===baKey(x))) return; baForget(b.name, b.cat, b.note); b.cat = cat; b.sub = null; b.ts = now; });
  save(); showUndo(prev, tf(/s$/i.test(String(name).trim()) ? "{x} go in {c} from now on" : "{x} goes in {c} from now on", { x:cap(name), c:catLabel(CAT(cat)) })); }
/* its category changed on Shop later: that is the newer word */
function catFixFollow(name, cat){ const was = catFixOf(name); if(was && was!==cat) catFixKeep(name, cat); }
function knownEntry(name){ const n=(name||"").toLowerCase().trim(); if(!n) return null;
  return state.items.find(i=>i.name.toLowerCase()===n) || state.buyAgain.find(e=>e.name.toLowerCase()===n) || null; }
function guessCat(name){ const n=(name||"").toLowerCase(); let best=null, bestLen=0;
  for(const[c,w] of Object.entries(DICT)) for(const x of w){ if(x.length>bestLen && n.includes(x)){ best=c; bestLen=x.length; } }
  return best; }

/* v2.46 (architecture review L17, phase 3): WEIGHT_RE, normWeight, parseEntry and parseLines live in js/parse.js */

const uid = () => Math.random().toString(36).slice(2,9)+Date.now().toString(36);
/* v2.25 R25: a list's code is its only key — anyone with it can open the list — so a new one is 128 random bits from the
   cryptographic generator (25 characters of base 36), not 8 characters of Math.random(). Older codes keep working. */
function newListCode(){
  try{ const b = new Uint8Array(16); crypto.getRandomValues(b); let n = 0n; for(const x of b) n = (n << 8n) | BigInt(x); return n.toString(36).padStart(25, "0"); }
  catch(e){ return (uid() + uid()).replace(/[^a-z0-9]/g, "").slice(0, 25); } }

/* ---- list code: from URL, else remembered on this device, else new ---- */
const params = new URLSearchParams(location.search);
const LS_LASTLIST = "ml_lastlist";
/* v2.56 item 2: an iPhone home-screen app always starts at the address it was installed from, which carries
   ?list=<the list it was installed on> — so it always opened that list. The address only wins now when it is a
   share link (it carries a join key), or when this phone does not know the list yet; otherwise the list used last
   opens. A list removed on this phone (ml_gonelists, item 6) is never brought back by the start address. */
const _bootUrlList = params.get("list"), _bootLast = localStorage.getItem(LS_LASTLIST);
const _bootKnown = (()=>{ try{ const a=JSON.parse(localStorage.getItem("ml_lists")||"[]"); return Array.isArray(a) ? a.map(x=>x && x.code).filter(Boolean) : []; }catch(e){ return []; } })();
const _bootGone = (()=>{ try{ const o=JSON.parse(localStorage.getItem("ml_gonelists")||"{}"); return (o && typeof o==="object") ? o : {}; }catch(e){ return {}; } })();
/* v2.62: one Siri shortcut for every list (?add= with no list). _bootOutside: the list named in the words, and the words with
   that name taken off ({from, text, code}); _outsideNoList: this browser knows no list, so a shortcut's words are not put on
   a brand-new empty one. var: boot-order rule. */
var _bootOutside = null, _outsideNoList = false;
/* what a link with a key asks for (js/sharekey.js startWith). _invite: { code, k } while its page is showing; _hold: this phone has no list
   of its own yet, so the invite's code is in place already, and nothing is read, joined or kept until the person says yes. var: boot-order rule */
var _invite = null, _hold = false, _addMe = "";
const _bootK = (params.get("k")||"").slice(0,64);
const _bootAsk = startWith({ code:_bootUrlList, k:_bootK, shortcut:params.has("add") || params.has("import"), known:_bootKnown.includes(_bootUrlList), gone:!!_bootGone[_bootUrlList],
  used:localStorage.getItem("ml_ki_"+_bootUrlList), home:isHomeScreenApp() });
let listCode = (()=>{
  if(params.has("add") && !_bootUrlList){
    let known = []; try{ const a=JSON.parse(localStorage.getItem("ml_lists")||"[]"); if(Array.isArray(a)) known = a.filter(x=>x && x.code && !_bootGone[x.code]); }catch(e){}
    if(known.length > 1){ const p = pickListFromText(params.get("add")||"", known);
      if(p){ _bootOutside = { from:(params.get("add")||"").trim(), text:p.text, code:p.code }; return p.code; } }
    if(known.length === 0) _outsideNoList = true;
  }
  if(_bootAsk === "invite"){ _invite = { code:_bootUrlList, k:_bootK, ...(params.get("home")==="1" ? { home:true, more:moreIn(params.get("more")) } : {}) };
    if(_bootLast && _bootKnown.includes(_bootLast) && !_bootGone[_bootLast]) return _bootLast;
    const own = _bootKnown.find(c=>!_bootGone[c]); if(own) return own;
    _hold = true; return _bootUrlList; }
  if(_bootUrlList && (_bootAsk === "open" || params.has("add") || params.has("import"))){   // a share link (or v2.62 a per-list Siri link): always honoured, and it un-gones the list
    if(_bootGone[_bootUrlList]){ try{ delete _bootGone[_bootUrlList]; localStorage.setItem("ml_gonelists", JSON.stringify(_bootGone)); }catch(e){} }
    return _bootUrlList; }
  const lastOK = _bootLast && _bootKnown.includes(_bootLast) && !_bootGone[_bootLast];
  if(_bootUrlList && _bootGone[_bootUrlList])
    return lastOK ? _bootLast : (_bootKnown.find(c=>!_bootGone[c]) || newListCode());
  if(_bootUrlList && _bootKnown.includes(_bootUrlList) && lastOK && _bootLast!==_bootUrlList) return _bootLast;
  return _bootUrlList || _bootLast || newListCode();
})();
/* v2.33: the list being made on this phone right now, the one place the thirteen categories start (an existing list keeps
   its own — the household's choice). The very first list, made at first launch, is one. var: boot-order rule.
   v2.56: still "no list given and none remembered" (a brand-new phone). */
var _freshList = (!_bootUrlList && !_bootLast) ? listCode : "";
if(!_hold) localStorage.setItem(LS_LASTLIST, listCode);
/* v2.44 (members by account): a share link may carry the list's join key (k) — keep it on this phone. It leaves the address bar, but not while its
   page is showing (a reload shows the page again), nor in an iPhone's Safari (addrKey) */
if(_bootAsk === "open"){ try{ localStorage.setItem("ml_ki_"+listCode, _bootK); if(!keyOver(_bootK, Date.now())) localStorage.setItem("ml_jk_"+listCode, _bootK); }catch(e){} }
if(!_invite && (params.get("list") !== listCode || params.has("k"))){ params.set("list", listCode); params.delete("k"); const k = addrKey(listCode); if(k) params.set("k", k);
  history.replaceState(null,"",location.pathname+"?"+params.toString()); }
/* An iPhone puts a site on the Home Screen with the address it shows, and that app shares nothing with Safari: without the key in the address, someone who
   joined in Safari and then added it was locked out. So Safari's address keeps a key that still works; the app uses it once (ml_ki_, startWith). */
function addrKey(code){ if(!isAppleMobile() || isHomeScreenApp()) return ""; let k = ""; try{ k = localStorage.getItem("ml_jk_"+code) || ""; }catch(e){} return k && !keyOver(k, Date.now()) ? k : ""; }
function addrSet(){ if(_invite) return; const k = addrKey(listCode); try{ history.replaceState(null, "", location.pathname + "?list=" + listCode + (k ? "&k=" + encodeURIComponent(k) : "")); }catch(e){} }

let LS = { me:"ml_me", collapse:"ml_collapse_"+listCode, cache:"ml_cache_"+listCode };
// Per-list learning stores (AI shop order + restock cadence) live under a list-suffixed key.
// One-time migration: the first list to load after this upgrade inherits any legacy global
// data, then the global key is dropped so other lists start their own learning.
function lkey(base){ return base + "_" + listCode; }
function loadLearn(base){ const k=lkey(base); let v=localStorage.getItem(k);
  if(v==null){ const g=localStorage.getItem(base); if(g!=null){ localStorage.setItem(k,g); localStorage.removeItem(base); v=g; } }
  try{ return JSON.parse(v||"null") || {}; }catch(e){ return {}; } }
let me = localStorage.getItem(LS.me) || null;
let collapse = JSON.parse(localStorage.getItem(LS.collapse) || '{"cats":[],"ba":false}');
collapse.checked = false;   // v2.10: the cart always opens folded; a tap unfolds it for the session
let densities = {}; try{ densities = JSON.parse(localStorage.getItem("ml_densities")||"null") || {}; }catch(e){ densities={}; }
const _legacyDensity = parseFloat(localStorage.getItem("ml_density")||"1") || 1;
function dens(){ const v=densities[optMode()]; return (typeof v==="number" && v) ? v : _legacyDensity; }
function setDensity(d){ const nd=Math.min(1.3,Math.max(0.7,Math.round(d*10)/10)); densities[optMode()]=nd; localStorage.setItem("ml_densities", JSON.stringify(densities)); render(); }
let styles = {}; try{ styles = JSON.parse(localStorage.getItem("ml_styles")||"null") || {}; }catch(e){ styles={}; }
function styl(){ return styles[optMode()] || (shopMode ? "normal" : "compact"); }
function setStyle(s){ styles[optMode()]=s; localStorage.setItem("ml_styles", JSON.stringify(styles)); render(); }
/* v1.42 items 5 & 8 — the palettes. "auto" means "whatever the theme says", which is how every
   existing install behaves, so it stays the default and nothing changes until the user picks. */
/* v3.25: the look lives in js/look.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through, and
   the point of start-up where its code used to run */
const LOOK_APP = { get TINT_BAND(){ return TINT_BAND; }, get WALL_TINTS(){ return WALL_TINTS; }, get _cardHexMemo(){ return _cardHexMemo; }, set _cardHexMemo(v){ _cardHexMemo = v; }, get catEntry(){ return catEntry; }, set catEntry(v){ catEntry = v; }, get catList(){ return catList; }, get curPageIdx(){ return curPageIdx; }, get dispBase(){ return dispBase; }, get esc(){ return esc; }, get finishOpen(){ return finishOpen; }, set finishOpen(v){ finishOpen = v; }, get gotoPage(){ return gotoPage; }, get itemEmojiOn(){ return itemEmojiOn; }, get largeCols(){ return largeCols; }, get listsOpen(){ return listsOpen; }, set listsOpen(v){ listsOpen = v; }, get openAdd(){ return openAdd; }, get render(){ return render; }, get openSettings(){ return openSettings; }, get state(){ return state; }, get t(){ return t; }, get tf(){ return tf; }, get tileCols(){ return tileCols; } };
lookBoot(LOOK_APP);
let useLoc = localStorage.getItem("ml_useloc"); useLoc = (useLoc===null ? true : useLoc==="1");
let storeSel = localStorage.getItem("ml_store") || "auto";      // "auto" | store id
let storeLocs = {}; try{ storeLocs = JSON.parse(localStorage.getItem("ml_storelocs")||"{}")||{}; }catch(e){ storeLocs={}; }
let locState = { checked:false, busy:false, ts:0, err:0, nearId:null, dist:Infinity };
const LOC_RADIUS_M = 250;  // within this many metres of a store's coords counts as being "at" it
function distM(a,b){ const R=6371000, toR=x=>x*Math.PI/180;
  const dLat=toR(b.lat-a.lat), dLng=toR(b.lng-a.lng);
  const s=Math.sin(dLat/2)**2 + Math.cos(toR(a.lat))*Math.cos(toR(b.lat))*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.min(1,Math.sqrt(s))); }
/* A16 Home is a real, rememberable place: it can save a GPS location and be auto-detected,
   but it has no aisles — being at Home always sorts by category. */
const HOME_STORE = { id:"home", name:"Home" };
/* v2.46: a store's name as shown — the built-in home store says "Home" in the app's language; every other name is the household's own */
function storeName(s){ return (s && s.id==="home" && s.name==="Home") ? t("Home") : s && s.id && s.name && isRealStore(s.id) ? shopTitle(s.id, s.name) : ((s && s.name) || ""); }   // v4.11: one name for each chain (js/shops.js)
function storeOverride(id){ return (state.storeMeta||{})[id] || {}; }   // {name?, hidden?} for built-in stores
function storeById(id){ if(id==="home") return HOME_STORE;
  const s = STORES.find(x=>x.id===id) || (state.stores||[]).find(x=>x.id===id); if(!s) return null;
  const ov=storeOverride(id); return ov.name ? {...s, name:ov.name} : s; }
function isCustomStore(id){ return (state.stores||[]).some(s=>s.id===id); }
function isRealStore(id){ return STORES.some(s=>s.id===id) || isCustomStore(id); }   // a pickable store (not auto/home/other)
function storeCoord(s){ if(!s) return null; if(storeLocs[s.id]) return storeLocs[s.id]; return (s.lat!=null)?{lat:s.lat,lng:s.lng}:null; }
// Which store's layout is in effect (manual pick wins, else GPS-detected, else none).
function activeStore(){ if(storeSel!=="auto") return storeById(storeSel); if(useLoc && locState.nearId) return storeById(locState.nearId); return null; }
function activeAisles(){ const s=activeStore(); return (s&&s.aisles) || AISLES_DAND; }
// Should Location sort show STORE aisle order right now?
function locActive(){ if(storeSel==="home"||storeSel==="other") return false; if(storeSel!=="auto") return true; if(!useLoc) return false; return !!(locState.checked && locState.nearId && locState.nearId!=="home"); }
/* v4.11: on Shop, where the phone has already said yes to location, look for the shop before the first tick; never a reason for the phone to ask */
let _lookAt=0;
function lookIfAllowed(){ if(storeSel!=="auto" || !useLoc || !hasGeolocation() || locState.busy || (locState.checked && Date.now()-locState.ts<120000) || Date.now()-_lookAt<120000 || !navigator.permissions) return; _lookAt=Date.now();
  try{ navigator.permissions.query({ name:"geolocation" }).then(p=>{ if(p.state==="granted" && shopMode) ensureLocCheck(); }).catch(()=>{}); }catch(e){} }
function ensureLocCheck(){
  if(storeSel!=="auto" || !useLoc) return;            // GPS only needed for auto-detect
  const now=Date.now();
  if(locState.busy) return;
  if(locState.checked && now-locState.ts < 120000) return;   // cache 2 min
  if(!hasGeolocation()){ locState={checked:true,nearId:null,busy:false,ts:now,err:0}; return; }
  locState.busy=true;
  /* v3.40 (the household: two shops a few metres apart in one market): the phone's precise location (GPS), best of a few readings,
     instead of one quick rough fix. When the reading cannot separate the two nearest shops (their distances differ by less than
     its accuracy), the app asks which one — the answer holds for this visit (3 h) — instead of guessing. */
  bestFix().then(
    pos=>{ const here={lat:pos.coords.latitude,lng:pos.coords.longitude}, acc=Math.max(5, +pos.coords.accuracy||50);
      const twins=(state.stores||[]).filter(x=>storeCoord(x)).map(builtShop).filter(Boolean);   // v4.12: added by the household for the same place: theirs is the one, and nobody is asked "Coles or Coles?"
      const ranked=[HOME_STORE,...STORES,...(state.stores||[])].filter(x=>!storeOverride(x.id).hidden && !twins.includes(x)).map(s=>{ const c=storeCoord(s); return c ? { s, d:distM(here,c) } : null; }).filter(Boolean).sort((a,b)=>a.d-b.d);
      const best=ranked[0]||null, bd=best?best.d:Infinity, next=ranked[1]||null;
      let nearId=(best&&bd<=LOC_RADIUS_M)?best.s.id:null, choose=null;
      if(nearId && next && next.d<=LOC_RADIUS_M && (next.d-bd) < Math.max(acc, 15) && best.s.id!=="home" && next.s.id!=="home"){
        choose=[best.s.id, next.s.id]; const pk=locPickGet(choose); if(pk) { nearId=pk; choose=null; } }
      locState={checked:true, nearId, busy:false, ts:Date.now(), err:0, dist:bd, here, acc, choose};
      /* a fix that lands during start-up waits for the first render, or that render wipes the Undo toast */
      if(!_booted){ _pendingFinish=choose ? null : locState.nearId; render(); return; }
      if(!choose && autoFinishAt(locState.nearId)) return;   // v3.40: never finish a cart on a guess between two shops
      render(); },
    err=>{ locState={checked:true, nearId:null, busy:false, ts:Date.now(), err:(err&&err.code)||1}; render(); });
}
/* v3.40: up to three precise readings within ~8 s; stops early at 15 m or better; the most accurate wins */
function bestFix(){ let best=null, n=0;
  const one=()=>getPosition({ enableHighAccuracy:true, maximumAge:0, timeout:6000 }).then(p=>{ if(!best || (+p.coords.accuracy||999) < (+best.coords.accuracy||999)) best=p; },()=>{});
  const good=p=>{ const a=+p.coords.accuracy; return !(a>0) || a<=15; };   // no accuracy reported (0): another reading will not say more
  const loop=()=>one().then(()=>{ n++; if(best && good(best)) return best; if(n<3) return loop(); return best; });
  const capped=Promise.race([loop(), new Promise(res=>setTimeout(()=>res(best), 8000))]);   // every wait ends: 8 s at most, the best reading so far
  return capped.then(b=>b || getPosition({ enableHighAccuracy:false, maximumAge:60000, timeout:8000 })); }
/* v3.40: "Which shop are you at?" — the pick for this pair of shops, for 3 hours (ml_locpick, on this phone) */
function locPickKey(ids){ return ids.slice().sort().join("|"); }
function locPickGet(ids){ try{ const o=JSON.parse(localStorage.getItem("ml_locpick")||"null"); return (o && o.k===locPickKey(ids) && Date.now()-o.at < 3*3600*1000 && ids.includes(o.id)) ? o.id : null; }catch(e){ return null; } }
function locPickSet(ids, id){ try{ localStorage.setItem("ml_locpick", JSON.stringify({ k:locPickKey(ids), id, at:Date.now() })); }catch(e){} }
/* v3.40: each shop's spot is learned — a precise reading taken there (the shop picked, or a shop finished there) moves the saved
   spot toward it, weighted by how many readings it already rests on (at most 10) and by the reading's accuracy */
function learnSpot(id, here, acc){ if(!id || id==="home" || !here || !(acc<=35)) return;
  const s=storeById(id), cur=storeCoord(s); if(!cur){ storeLocs[id]={ lat:here.lat, lng:here.lng, n:1 }; }
  else { if(distM(cur, here) > 150) return;   // far from where it was saved: not this shop's spot
    const n=Math.min(10, (storeLocs[id] && storeLocs[id].n) || 1), w=1/(n+1);
    storeLocs[id]={ lat:cur.lat+(here.lat-cur.lat)*w, lng:cur.lng+(here.lng-cur.lng)*w, n:n+1 }; }
  try{ localStorage.setItem("ml_storelocs", JSON.stringify(storeLocs)); }catch(e){} }
/* v4.13 (O, 1 January 2027, of two stalls in one market: "obviously the user said, oh, this is two different spots. So I think this should be logged"): each time a shop's
   place is saved, where, how sure the phone was (acc, metres; m = from the map) and how far the shops already saved within LOC_RADIUS_M are; and each answer to "Which shop
   are you at?", with the two distances and no place. To check a more precise location against later. On this phone only (ml_storelog), the last 60, never home */
function pinLog(e){ if(!e.id || e.id==="home") return; try{ const a=JSON.parse(localStorage.getItem("ml_storelog")||"[]"); localStorage.setItem("ml_storelog", JSON.stringify([...(Array.isArray(a) ? a : []), Object.assign({ t:Date.now() }, e)].slice(-60))); }catch(x){} }
function pinSaved(id, at, acc, map){ const r5=x=>Math.round(x*1e6)/1e6; pinLog({ k:"save", id, lat:r5(at.lat), lng:r5(at.lng), acc:acc||0, ...(map ? { m:1 } : {}), near:[...STORES, ...(state.stores||[])].filter(s=>s.id!==id && !storeOverride(s.id).hidden && storeCoord(s)).map(s=>[s.id, Math.round(distM(at, storeCoord(s)))]).filter(x=>x[1]<=LOC_RADIUS_M) }); }
function locChooseHTML(){ const ch=locState && locState.choose; if(!ch || storeSel!=="auto") return "";
  return `<div class="installcard" id="locChoose" role="region" aria-label="${t("Which shop are you at?")}">
    <div class="ic-t">${PIN_SVG(16)} ${t("Which shop are you at?")}</div>
    <div class="ic-b">${tf("Two of your shops are closer together than your phone can tell here (±{n} m).", { n:Math.round(locState.acc||0) })}</div>
    <div class="ic-btns" style="flex-wrap:wrap">${ch.map(id=>`<button class="catchip${locState.nearId===id?' on':''}" data-locpick="${esc(id)}">${esc(branchTitle(id)||storeName(storeById(id))||id)}</button>`).join("")}</div></div>`; }
/* v2.10: the cart finishes itself. When location confirms you are at a saved store that is NOT the one
   the cart was filled at, that trip is over: the ticked items are saved to Regulars exactly as Finish
   does, with the same Undo. Only a positive match counts. No fix, home, or an unknown store never finish
   anything, and neither does a cart whose items were ticked with no store known. A web app cannot watch
   location in the background, so this happens the next time the app is opened or checks location. */
let _booted=false, _pendingFinish=null;   // v2.10: see ensureLocCheck and the last lines of the module
function autoFinishAt(nearId){
  if(!nearId || !isRealStore(nearId)) return false;
  const ck=state.items.filter(i=>i.checked); if(!ck.length) return false;
  const last=ck.reduce((a,i)=>((i.checkedAt||0)>(a.checkedAt||0)?i:a), ck[0]);
  const from=last.checkedStore||""; if(!from || from===nearId) return false;
  if(sameShop(from, nearId) && !(storeCoord(storeById(from)) && storeCoord(storeById(nearId)))) return false;   // v4.11: one Coles, but another Coles is another trip
  const name=(sameShop(from, nearId) && branchTitle(from)) || storeName(storeById(from))||"your last shop";
  sweep(`Finished your ${name} shop · ${ck.length} saved to Regulars`); return true; }
/* v2.48 first-time use (Do later L1; docs/onboarding-proposal.md). Four moments, each asked once per phone
   (ml_onb) and never twice in one visit (_onbLater, "Not now"):
   1. Your shops — the first time in Shop, before anyone set up shops on this list: untick, add, then location.
   2. How it works — the tip, once there are items and no Regulars yet.
   3. Pin this shop (a) when ticking at a picked shop with no location, or Which shop is this (b) when
      auto-detect found nothing — the answer pins it and back-fills the last three hours of ticks. v4.06: (b) is
      not a card: it is asked under the list's name (onbWhichIds).
   6. Aisle map — the second day at a shop with no map, while there.
   1 and 2 are for a NEW phone only (onb.fresh, set when it first gives its name, or by the Settings reset), so a
   household already using the app is not lectured. ONE card at a time: onbCardHTML returns the first that applies, and the list shows it only when the
   look / install / card / receipt cards are all quiet. visits only counts days for moment 6 — a tick is
   not a purchase, nothing else is learned from it. v4.11: onb.off (Settings › Shopping › Behaviour) stops all of them. */
var _onbLater = {};        // session-only "Not now": "shops", "pin:"+id, "map:"+id
var _whichOpen = false;    // v4.06: the shops of "Which shop?" are showing, under the top bar. var: boot-order rule
var _onbShopsOpen = false; // the shops card stays up once shown, though touching a chip fills storeMeta
function onbWire(){
  const q=s=>app.querySelector(s), on=(s,f)=>{ const b=q(s); if(b) b.onclick=f; };
  app.querySelectorAll("[data-onb-store]").forEach(b=>b.onclick=()=>{ const id=b.dataset.onbStore, hide=!storeOverride(id).hidden, l=[...STORES, ...(state.stores||[])].map(x=>x.id).filter(x=>sameShop(x, id)); state.storeMeta=Object.assign({}, state.storeMeta);
    l.forEach(x=>{ const o=Object.assign({}, state.storeMeta[x]); if(hide) o.hidden=true; else delete o.hidden; state.storeMeta[x]=o; });
    save(); render(); });
  on("#onbShopAdd", ()=>{ const inp=q("#onbShopName"); const name=((inp&&inp.value)||"").trim(); if(!name) return;
    state.stores=state.stores||[]; state.stores.push({ id:"c"+uid().slice(0,6), name, aisles:[] }); save(); render(); });
  on("#onbShopsDone", ()=>{ onbSet(o=>{ o.shops="done"; }); _onbShopsOpen=false; if(useLoc) ensureLocCheck(); render(); });
  on("#onbShopsSkip", ()=>{ onbSet(o=>{ o.shops="skip"; }); _onbShopsOpen=false; render(); });
  on("#onbPinGo", ()=>pinStoreHere(storeSel));
  on("#onbPinLater", ()=>{ _onbLater["pin:"+storeSel]=1; render(); });
  on("#onbPinNever", ()=>{ const id=storeSel; onbSet(o=>{ o.pin=o.pin||{}; o.pin[id]="never"; }); render(); });
  app.querySelectorAll("[data-onb-here]").forEach(b=>b.onclick=()=>{ const id=pickKey(b.dataset.onbHere); _whichOpen=false; render();
    const backfill=at=>{ const b=at||id; for(const it of (state.items||[])){ if(it.checked && !it.checkedStore && (Date.now()-(it.checkedAt||0))<3*3600000){ it.checkedStore=b; markDirty(it.id); } } save(); };   // v4.11: the very shop it was pinned as; the chain's id would look like another trip and finish the cart
    if(!hasGeolocation()){ backfill(); showToast(t("Location not available here")); render(); return; }
    pinStoreHere(id, backfill); });
  /* v4.06 "Which shop?", under the list's name. The pin opens it too while it is asked, and says so with a dot. */
  const which=on=>{ _whichOpen=on; render(); const f=q(on ? "#whPan button" : "#hWhich"); if(f) f.focus({ preventScroll:true }); };
  on("#hWhich", ()=>which(!_whichOpen));
  on("#onbWhichLater", ()=>{ _whichOpen=false; onbSet(o=>{ o.whichDay=dayKey(new Date()); }); showToast("I won’t ask again today"); });
  on("#onbWhichNever", ()=>{ _whichOpen=false; onbSet(o=>{ o.which="never"; }); showToast("The location button still sets the shop"); });
  on("#whOther", ()=>{ _whichOpen=false; shopPickOpen(); });
  const wb=q("#whBg"); if(wb){ wb.onclick=e=>{ if(e.target===wb) which(false); }; wb.onkeydown=e=>{ if(e.key==="Escape") which(false); };
    q("#topfix").addEventListener("click", e=>{ if(e.target.closest("#hWhich, #tcShop")) return; _whichOpen=false; setTimeout(()=>{ if(document.getElementById("whBg")===wb) render(); }, 0); }, true); }   // anything else in the bar closes it on its way
  const mg=q("#onbMapGo"); const mid=mg ? mg.dataset.onbMap : "";
  on("#onbMapGo", ()=>{ amShut(); amTipSeen(); amOpen=mid; render(); });   // the card has just said what the sheet's tip says
  on("#onbMapLater", ()=>{ _onbLater["map:"+mid]=1; render(); });
  on("#onbMapNever", ()=>{ onbSet(o=>{ o.map=o.map||{}; o.map[mid]="never"; }); render(); });
  on("#onbTipOk", ()=>{ onbSet(o=>{ o.tip=1; }); render(); });
  on("#onbGuideHide", ()=>{ onbSet(o=>{ o.guide=1; }); render(); });   // v3.33
  on("#onbGuideDone", ()=>{ onbSet(o=>{ o.guide=1; }); render(); });
  on("#onbGuideIdeas", ()=>{ if(collapse.regAll===false){ collapse.regAll=true; localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); }
    const s=document.querySelector(".plansec"); if(s) s.scrollIntoView({ behavior:"smooth", block:"start" }); });
  on("#onbGuideSmart", ()=>openAdd());
}
function setStoreHere(){
  if(storeSel==="auto"){ showToast("Pick a store first, then Set store here"); return; }
  if(!hasGeolocation()){ showToast("Location not available here"); return; }
  pinStoreHere(storeSel);
}
/* v4.11: the shop you are at, picked by hand; Auto-detect turned on or off (off, you are nowhere until you pick) */
function shopSet(v){ if(storeSel!==v){ storeSel=v; localStorage.setItem("ml_store", v); locState={checked:false,busy:false,ts:0,err:0,nearId:null,dist:Infinity}; } if(v==="auto") ensureLocCheck(); render(); }
function setAutoShop(on, quiet){ if(on && !useLoc && !quiet){ useLoc=true; localStorage.setItem("ml_useloc","1"); } if(quiet){ storeSel="auto"; localStorage.setItem("ml_store","auto"); return; } shopSet(on ? "auto" : activeStore() ? activeStore().id : "other"); }
function shopPriceCount(key){ let n=0; for(const a of Object.values(state.prices||{})) if(Array.isArray(a) && a.some(r=>r && !r.f && shopKey(r.s, r.sn)===key)) n++; return n; }   // items it has a price for
function shopSpentNow(key){ const m=monthKey(dayKey(new Date())); return spendAll().filter(e=>e && monthKey(e.d)===m && shopKey(e.s, e.sn)===key).reduce((a, e)=>a+(+e.tot||0), 0); }
function pinStoreHere(id, onDone, spot){   // v2.48 setStoreHere's body for any store (the onboarding pin cards use it too)
  showToast("Getting location…");
  /* v3.40 (the household): the precise reading, best of a few; and a shop saved here no longer wipes the saved spot of any other shop
     within 120 m (v1.28) — two stalls a few metres apart both keep theirs, and the app asks between them when it cannot tell */
  (spot ? Promise.resolve({ coords:{ latitude:spot.lat, longitude:spot.lng, accuracy:0 } }) : bestFix()).then(   // v4.11: the built-in map's own spot
    pos=>{ const here={lat:pos.coords.latitude,lng:pos.coords.longitude}, acc=Math.round(+pos.coords.accuracy||0); { const b=branchHere(id, here); if(b!==id){ if(storeSel===id){ storeSel=b; localStorage.setItem("ml_store", b); } for(const it of (state.items||[])) if(it.checked && it.checkedStore===id && (Date.now()-(it.checkedAt||0))<3*3600000){ it.checkedStore=b; markDirty(it.id); } id=b; save(); } }   // what was just ticked here goes with it
      storeLocs[id]={ lat:here.lat, lng:here.lng, n:1 }; localStorage.setItem("ml_storelocs", JSON.stringify(storeLocs)); pinSaved(id, here, acc, !!spot);
      _lookAt=0; locState = spot && storeSel==="auto" ? { checked:true, busy:false, ts:Date.now(), err:0, nearId:id, dist:0, here, acc:0 } : { checked:false, busy:false, ts:0, err:0, nearId:null, dist:Infinity };   // force a fresh detection; a spot from the map was just answered with Yes
      showToast(tf("Saved {x} ✓", { x:storeName(storeById(id))||t("store") }) + (acc ? " · " + tf("±{n} m", { n:acc }) : ""));
      onDone && onDone(id); render(); },
    err=>{ showToast("Couldn’t get location — check permissions"); });
}
// Known stores. Coords are best-estimate centres; refine on-site with “Set … location here”.
const MARKET_CATS = ["meat","vegetable","fruit","fresh","dairy","deli","bakery"];   // v2.33: + the thirteen's fresh counters   // Dandenong market only stocks these
// At a market store, only meat & seafood, vegetable, fruit and fresh are shown.
function storeShows(it){ const st=activeStore(); return (st&&st.market) ? MARKET_CATS.includes(it.cat) : true; }
/* v2.27 a shop with its own aisle map (state.aislemap) is walked in the map's order: an item goes to the first aisle whose
   sign names its aisle type (js/aisles.js), and what the map cannot place comes after, in the usual order. A market keeps
   its own short order. */
var _shopMapMemo = null;   // var: render() reads it at boot
function ownMap(id){ const m = id && state.aislemap && state.aislemap[id]; return m && Array.isArray(m.aisles) && m.aisles.length ? m : null; }
/* v4.12: a shop whose own aisle guide is in the app (js/data/catalog.js), until the household gives it an order of its own */
const _guides = {};
function builtShop(s){ return s ? STORES.find(x => x.id === s.id) || STORES.find(x => x.same && x.same.test(s.name || "")) || null : null; }   // a shop the household added for the same place counts as it
function builtMap(id){ const st = id ? builtShop(storeById(id)) : null; return st && st.guide ? _guides[st.id] || (_guides[st.id] = { aisles:st.guide, g:1 }) : null; }
function shopMap(id){ const m = ownMap(id) || builtMap(id); if(!m) return null;
  if(_shopMapMemo && _shopMapMemo.src === m) return _shopMapMemo.mapped;
  const mapped = mapAisles(m.aisles, m.g); _shopMapMemo = { src:m, mapped }; return mapped; }
function aisleRank(it){ const st = activeStore(), am = (st && !st.market) ? shopMap(st.id) : null;
  if(am){ const i = mapRank(am, it.name, it.cat); if(i >= 0) return 200 + i; const b = aisleRankBase(it);
    return am.guide && b < 10 ? b : 1000 + b; }   /* v4.12: a guide numbers no fresh counter: meat, vegetables and fruit come before its aisles, as in every shop with no map */
  return aisleRankBase(it); }
function aisleRankBase(it){ const c=it.cat;
  const st=activeStore();
  if(st && st.market){ const i=MARKET_CATS.indexOf(c); return i<0 ? 900 : (i+1); }  // meat→1 veg→2 fruit→3 fresh→4
  if(c==="meat") return 1;        // meat & seafood pinned to the very top
  if(c==="vegetable") return 2;
  if(c==="fruit") return 3;
  if(c==="alcohol" || c==="liquor") return 99;    // last (v2.33: liquor in the thirteen)
  if(c==="asian") return 98;      // 2nd from last
  if(c==="health") return 97;     // 3rd from last
  const n=(it.name||"").toLowerCase();
  for(const a of activeAisles()){ if(a.words.some(w=>n.includes(w))) return a.r; }
  const cf={fresh:23,bulk:17,others:90, bakery:5,deli:21,dairy:23,pantry:17,snacks:40,frozen:60,household:80}[c];   // v2.33 the thirteen's
  return cf!=null?cf:75;
}
function byAisle(a,b){ const ra=aisleRank(a),rb=aisleRank(b); if(ra!==rb) return ra-rb; return bySortKey(a,b); }

/* A19 AI shop order — learns the order you actually check categories at each
   store and reorders future trips. Starts identical to Location (aisleRank
   baseline) and diverges as data accumulates. Purely local; no LLM call. */
let aiOrder = loadLearn("ml_aiorder");
let _aiTripCats = [];   // distinct categories checked so far this shopping trip, in order
/* A25 item-level AI — learns the order you check individual ITEMS (not just
   categories) at each store, so the walk reorders item-by-item. Frozen per trip
   at shop-entry (aiResetTrip) so it can't reshuffle mid-shop; applies next trip. */
let _aiTripItems = [];
let aiItems = loadLearn("ml_aiitems");
let aiItemsApplied = loadLearn("ml_aiitemsapplied");
function aiItemKey(name,cat){ return (name||"").toLowerCase().trim()+"|"+cat; }
function aiStoreKey(){ const s=activeStore(); if(s&&s.id) return s.id; return storeSel||"default"; }
function aiSortOK(){ if(storeSel==="home"||storeSel==="other") return false; const s=activeStore(); return !(s && s.id==="home"); }   // no AI at Home (incl. auto-detected) or "Other" — category default there
function aiResetTrip(){ _aiTripCats = []; _aiTripItems = [];
  const key = aiStoreKey();                                              // freeze the learned item order for this trip
  aiItemsApplied[key] = Object.assign({}, aiItems[key]||{});
  try{ localStorage.setItem(lkey("ml_aiitemsapplied"), JSON.stringify(aiItemsApplied)); }catch(e){}
}
function aiRecordCheck(cat, name){
  if(!aiSortOK()) return;                                                // skip at Home/Other
  const key = aiStoreKey(); const A = 0.35;                              // EMA weight — adapts but resists one-off noise
  const ik = name ? aiItemKey(name,cat) : null;                         // item-level (primary signal)
  if(ik && !_aiTripItems.includes(ik)){ const r=_aiTripItems.length; _aiTripItems.push(ik);
    const im = aiItems[key] || (aiItems[key] = {});
    im[ik] = (im[ik]==null) ? r : im[ik]*(1-A) + r*A;
    try{ localStorage.setItem(lkey("ml_aiitems"), JSON.stringify(aiItems)); }catch(e){} }
  if(cat && !_aiTripCats.includes(cat)){ const r=_aiTripCats.length; _aiTripCats.push(cat);   // category-level (diagnostic + cold-start)
    const store = aiOrder[key] || (aiOrder[key] = {});
    store[cat] = (store[cat]==null) ? r : store[cat]*(1-A) + r*A;
    try{ localStorage.setItem(lkey("ml_aiorder"), JSON.stringify(aiOrder)); }catch(e){} }
}
// B7: display ranks against the ACCEPTED order (aiApplied), never the live EMA —
// so the list can't silently reshuffle mid-shop while learning keeps updating aiOrder.
let aiApplied = loadLearn("ml_aiapplied");
let aiDismiss = loadLearn("ml_aidismiss");
function aiItemPos(it){ const ap=aiItemsApplied[aiStoreKey()]; if(!ap) return null; const v=ap[aiItemKey(it.name,it.cat)]; return (v==null)?null:v; }
function aiRank(it){
  const ap = aiItemsApplied[aiStoreKey()];
  if(!ap || !Object.keys(ap).length){ const s = activeStore(); return (s && shopMap(s.id)) ? aisleRank(it) : catIndexOf(it.cat); }   // reset/cold → the shop's aisle map if it has one (v2.27), else CATEGORY order, until it learns
  const p = aiItemPos(it); if(p!=null) return p;                        // learned ITEM position (item-level order)
  const catPos = Object.keys(ap).filter(k=>k.slice(k.lastIndexOf("|")+1)===it.cat).map(k=>ap[k]);
  if(catPos.length) return catPos.reduce((a,b)=>a+b,0)/catPos.length + 0.5;   // unseen item → near its learned category-mates
  return 900 + catIndexOf(it.cat);                                      // brand-new category → after learned ones, in category order
}
function byAI(a,b){ const ra=aiRank(a),rb=aiRank(b); if(ra!==rb) return ra-rb; return bySortKey(a,b); }
function aiSeenCount(){ return Object.keys(aiOrder[aiStoreKey()]||{}).length; }
function aiSeq(map,key){ const s=map[key]||{}; return Object.keys(s).sort((a,b)=>s[a]-s[b]); }   // categories in learned/accepted order
// B7: is there a freshly-learned order that reorders the current list vs what's shown, and not yet dismissed?
function aiProposal(){
  const key=aiStoreKey();
  if(Object.keys(aiOrder[key]||{}).length < 2) return null;                         // need enough signal
  const onList=[...new Set(state.items.filter(i=>!i.checked).map(i=>i.cat))];
  const prop=aiSeq(aiOrder,key).filter(c=>onList.includes(c));
  if(prop.length < 2) return null;                                                  // fewer than 2 learned cats on the list
  const curL=onList.slice().sort((a,b)=>aiRank({cat:a,name:""})-aiRank({cat:b,name:""})).filter(c=>prop.includes(c));
  const propKey=prop.join(">");
  if(propKey===curL.join(">")) return null;                                         // already in the learned order → nothing to propose
  if(aiDismiss[key]===propKey) return null;                                         // this exact proposal was dismissed
  return { key, propKey };
}
function aiResetStore(k){ const key=typeof k==="string" ? k : aiStoreKey();
  delete aiOrder[key]; delete aiApplied[key]; delete aiDismiss[key]; delete aiItems[key]; delete aiItemsApplied[key]; _aiTripCats=[]; _aiTripItems=[];
  try{ localStorage.setItem(lkey("ml_aiorder"),JSON.stringify(aiOrder)); localStorage.setItem(lkey("ml_aiapplied"),JSON.stringify(aiApplied)); localStorage.setItem(lkey("ml_aidismiss"),JSON.stringify(aiDismiss)); localStorage.setItem(lkey("ml_aiitems"),JSON.stringify(aiItems)); localStorage.setItem(lkey("ml_aiitemsapplied"),JSON.stringify(aiItemsApplied)); }catch(e){}
  showToast("AI reset — category order until it relearns"); render(); }   // stay in AI sort; cold AI = category order
function aiApplyProposal(){
  const key=aiStoreKey();
  aiApplied[key]=Object.assign({}, aiOrder[key]);                                   // snapshot the learned order as accepted
  delete aiDismiss[key];
  try{ localStorage.setItem(lkey("ml_aiapplied"), JSON.stringify(aiApplied)); localStorage.setItem(lkey("ml_aidismiss"), JSON.stringify(aiDismiss)); }catch(e){}
  render();
}
function aiDismissProposal(){
  const p=aiProposal(); if(p){ aiDismiss[p.key]=p.propKey; try{ localStorage.setItem(lkey("ml_aidismiss"), JSON.stringify(aiDismiss)); }catch(e){} }
  render();
}
/* v2.16: the learned shop order travels with the list. When a shop is finished (Save to Regulars, or the cart
   finishing itself), this phone writes its learned order for that store into the list — state.aisle[store] =
   { items, cats, ts }. Every phone adopts a store's entry when it is newer than the last one it took, merging
   it over what it learned itself; it takes effect from the next trip. */
function aiAdopt(){ try{
  const A=(state && state.aisle) || {}; let seen={};
  try{ seen=JSON.parse(localStorage.getItem(lkey("ml_aiseen"))||"{}")||{}; }catch(e){}
  let changed=false;
  Object.keys(A).forEach(k=>{ const r=A[k]; if(!r || typeof r!=="object" || !(+r.ts>(+seen[k]||0))) return;
    if(r.items && typeof r.items==="object") aiItems[k]=Object.assign({}, aiItems[k]||{}, r.items);
    if(r.cats && typeof r.cats==="object") aiOrder[k]=Object.assign({}, aiOrder[k]||{}, r.cats);
    seen[k]=+r.ts; changed=true; });
  if(changed){ try{ localStorage.setItem(lkey("ml_aiitems"),JSON.stringify(aiItems)); localStorage.setItem(lkey("ml_aiorder"),JSON.stringify(aiOrder));
    localStorage.setItem(lkey("ml_aiseen"),JSON.stringify(seen)); }catch(e){} }
}catch(e){} }
function aiPublish(){ try{
  if(!aiSortOK()) return; const k=aiStoreKey(); if(!k || k==="default") return;
  const items=aiItems[k]||{}, cats=aiOrder[k]||{}; if(!Object.keys(items).length && !Object.keys(cats).length) return;
  const ts=Date.now();
  state.aisle=Object.assign({}, state.aisle||{}, { [k]:{ items:Object.assign({}, items), cats:Object.assign({}, cats), ts } });
  try{ const seen=JSON.parse(localStorage.getItem(lkey("ml_aiseen"))||"{}")||{}; seen[k]=ts; localStorage.setItem(lkey("ml_aiseen"),JSON.stringify(seen)); }catch(e){}
}catch(e){} }

/* B4 predictive replenishment — on-device. Logs a purchase whenever items are
   swept (bought), estimates each item's typical interval, and on the user's
   chosen cadence proposes restocking items that are due. Adds only on tap;
   global on/off; explainable; nothing leaves the device. */
const DAY_MS = 86400000;
let purch = loadLearn("ml_purch");
let predictCfg = { on:true, freq:"weekly", day:1 };                 // day: 0=Sun..6=Sat (JS getDay); default Mon
try{ const p=JSON.parse(localStorage.getItem("ml_predict")||"null"); if(p&&typeof p==="object") predictCfg=Object.assign(predictCfg,p); }catch(e){}
let predictSeen = loadLearn("ml_predict_seen");
let predictWhyOpen = false;
function savePredictCfg(){ try{ localStorage.setItem("ml_predict", JSON.stringify(predictCfg)); }catch(e){} }
function savePredictSeen(){ try{ localStorage.setItem(lkey("ml_predict_seen"), JSON.stringify(predictSeen)); }catch(e){} }
let _predReset = 0; try{ _predReset = +localStorage.getItem("ml_predict_reset")||0; }catch(e){}
function applyPredictReset(ts){                                     // wipe learned restock cadence (shared history + local mirror)
  purch={}; predictSeen={};
  state.purch = purch;                                             // clear the shared copy too
  try{ localStorage.setItem(lkey("ml_purch"),"{}"); savePredictSeen(); localStorage.setItem("ml_predict_reset", String(ts)); }catch(e){}
  _predReset = ts;
}
function resetPredictions(){                                        // reset on this device only
  applyPredictReset(Date.now());
  showToast("Predictions reset — restock suggestions cleared"); render();
}
function resetPredictionsServer(){                                  // reset across the whole household via the synced epoch
  const ts=Date.now(); applyPredictReset(ts); state.predictReset=ts; save();
  showToast("Predictions reset for all devices"); render();
}
function recordPurchase(items){
  const now=Date.now();
  if(!state.purch || typeof state.purch!=="object") state.purch={};
  purch = state.purch;                                               // record into the shared history (sweep()'s save() syncs it)
  for(const it of items){ const nm=(it.name||"").trim(); if(!nm) continue; const key=nm.toLowerCase()+"|"+it.cat;
    const rec = purch[key] || (purch[key]={name:nm,cat:it.cat,qty:it.qty||1,weight:it.weight||"",sub:it.sub||"",ts:[]});
    rec.name=nm; rec.cat=it.cat; if(it.qty) rec.qty=it.qty; if(it.weight!=null) rec.weight=it.weight; if(it.sub!=null) rec.sub=it.sub;
    if(!rec.ts.length || now-rec.ts[rec.ts.length-1] > 6*3600000) rec.ts.push(now);   // ignore same-day re-sweeps
    rec.ts = rec.ts.slice(-8);
  }
}
function _median(a){ if(!a.length) return 0; const s=a.slice().sort((x,y)=>x-y); const m=Math.floor(s.length/2); return s.length%2?s[m]:(s[m-1]+s[m])/2; }
function cadenceOf(rec){ const ts=(rec&&rec.ts)||[]; if(ts.length<2) return 0; const g=[]; for(let i=1;i<ts.length;i++) g.push(ts[i]-ts[i-1]); return _median(g); }
/* v2.01: the pantry, from evidence rather than data entry. The household already records every shop
   (purch); if something was bought recently relative to how often it is bought — well inside its
   usual cycle, or in the last three days — it is probably still in the cupboard. Matched by NAME
   only: a recipe's "olive oil" and the list's "Olive oil" in another category are the same bottle. */
function probablyHave(name){
  const n=String(name||"").trim().toLowerCase(); if(!n) return null;
  let best=null, last=0;
  for(const key in purch){ const rec=purch[key];
    if(!rec || String(rec.name||"").trim().toLowerCase()!==n) continue;
    const t=Math.max(0, ...((rec.ts||[]).filter(x=>isFinite(x))));
    if(t>last){ last=t; best=rec; } }
  if(!best) return null;                                   // never bought: unknown means buy it
  const elapsed=Date.now()-last, cad=cadenceOf(best);
  if((cad && elapsed<cad*0.6) || elapsed<3*DAY_MS) return { days:Math.max(0, Math.floor(elapsed/DAY_MS)) };
  return null;
}
/* v2.01: a review row the pantry says is probably had starts unticked and says why. */
function markHave(row){ const h=probablyHave(row.name); if(h){ row.sel=false; row.have=true; row.haveDays=h.days; } return row; }
function predictPeriod(d){ d=d||new Date();
  if(predictCfg.freq==="monthly") return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
  const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()); const days=Math.floor(t.getTime()/DAY_MS);
  return "W"+Math.floor((days+3)/7);                                 // Monday-aligned week bucket
}
/* v4.08: low = for the empty Shop page. There six tiles are all there is to see, so what the household stopped buying is left out (Type lists it still:
   the longest overdue came first, for ever), and what it buys most comes first. */
function predictDue(low, all){
  const now=Date.now(), out=[], period=predictPeriod();
  const dz=(predictSeen[period]&&predictSeen[period].dismissed)||[];
  for(const key in purch){ const rec=purch[key]; const cad=cadenceOf(rec); if(!cad) continue;
    const days=cad/DAY_MS; if(days<1.5 || days>75) continue;         // ignore implausible cadences
    const last=rec.ts[rec.ts.length-1], elapsed=now-last;
    if(elapsed < cad*0.85) continue;                                 // not due yet
    if(low && elapsed > Math.max(cad*3, cad+28*DAY_MS)) continue;     // three rounds missed, and four weeks at least (a holiday is not that)
    if(dz.includes(key)) continue;                                   // dismissed this period
    if(state.items.some(i=>!i.checked && (i.name||"").toLowerCase()===rec.name.toLowerCase() && i.cat===rec.cat)) continue;   // already on list
    out.push({ key, name:rec.name, cat:rec.cat, qty:rec.qty||1, weight:rec.weight||"", sub:rec.sub||"", cadenceDays:Math.max(1,Math.round(days)), last, over:elapsed/cad, n:rec.ts.length });
  }
  if(low){ const seen=new Set(); return out.sort((a,b)=>(b.n-a.n)||(b.over-a.over)).filter(d=>{ const k=d.name.toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, all ? 60 : 6); }   // one name once, whatever its categories
  out.sort((a,b)=>b.over-a.over);
  return out.slice(0,6);
}
/* v4.08 the empty Shop page (O, 28 December 2026: "I don't really like to repeat control, so I don't like the microphone and a plus below the list is
   empty"; from the mock-ups O chose 2, Running low). Up to six things probably due, from what past shops recorded; a tap puts one on the list and its
   tile fills in where it is, so the next one is still under the finger. Nothing due (just after a shop), or Restock suggestions off: the basket and one line.
   _low is this page while it shows: rows, and ids (row key -> the item a tap here made). It gives way to the usual list as soon as something else is on
   the list, at a shop, with something in the cart, or when Shop is left (another page, the app put away, Shop pressed again) — never in the aisles,
   where a tap has to tick. var: render reads them at boot. */
var _low = null;
function lowEnd(){ const was = !!_low; _low=null; return was; }
function lowPage(atShop, done){ const L=state.items;
  if(!L.length){ _low={ code:listCode, ids:{}, rows: predictCfg.on ? predictDue(true) : [] }; return _low; }
  if(_low && (_low.code!==listCode || atShop || done || !L.every(i=>Object.values(_low.ids).includes(i.id)))) lowEnd();
  return _low; }
function lowEvery(d){ return d===1 ? t("every day") : d===7 ? t("every week") : d<11 ? tf("every {n} days", { n:d }) : tf("every {n} weeks", { n:Math.max(2, Math.round(d/7)) }); }
const LOW_TICK = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
function lowTile(d){ const it=state.items.find(i=>i.id===_low.ids[d.key]), cat=CAT(catShown(it ? it.cat : newCat(d.cat, d.name))), on=!!it, full=itemFill()==="full";
  return tileHTML({ cls:on ? "reg-in" : "reg-out", attrs:`data-low="${esc(d.key)}" aria-pressed="${on}"`, color:cat.color, full,
    style: full ? fullStyle(cat.color, on) : itemFill()==="soft" ? (on ? fullStyle(cat.color, on) : softStyle(cat.color)) : itemFill()==="empty" ? "" : `border-left:4px solid ${catEdge(cat.color, on)}`,
    icon:tileIcon(itemIcon(d.name, cat.id), metaCol(cat.color, on, full && on), ""), name:cap(tileName(d.name)), note:on ? t("On the list") : lowEvery(d.cadenceDays),
    amt:amtText(it ? it.qty : d.qty, it ? it.weight : d.weight), marks:on ? [{ k:"low", h:`<span class="pmark">${LOW_TICK}</span>` }] : [] }); }
function lowHTML(){ const R=_low.rows, n=state.items.length;
  if(!R.length) return `<div class="empty" style="--dn:${dens()}"><div class="empty-basket">${BASKET_SVG}</div><p class="empty-title">${t("Your list is empty")}</p></div>`;
  return `<div class="empty emptylow" style="--dn:${dens()}"><p class="empty-title">${n ? tf("{n} on your list", { n }) : t("Your list is empty")}</p>
    <p class="empty-sub">${t("Probably running low. Tap to add, hold to hide.")}</p><div class="pills">${R.map(lowTile).join("")}</div></div>`; }
function lowTap(key){ const d=_low && _low.rows.find(x=>x.key===key); if(!d) return;
  const id=_low.ids[key]; if(id && state.items.some(i=>i.id===id)){ delete _low.ids[key]; removeFromList(id); return; }
  const r=putItem({ name:d.name, qty:d.qty, cat:d.cat, weight:d.weight, sub:d.sub }, { anyNote:true }); if(!r) return;
  _low.ids[key]=r.item.id; playPlan(true); save(); render(); }
/* held: one on the list opens its details; a wrong guess goes away for the week (or the month, as Restock suggestions is set), with Undo */
function lowHold(key){ const d=_low && _low.rows.find(x=>x.key===key); if(!d) return;
  const id=_low.ids[key]; if(id && state.items.some(i=>i.id===id)){ editItemById(id); return; }
  _low.rows=_low.rows.filter(x=>x!==d); predictDismiss(key);
  toast=tf("{x} hidden for now", { x:cap(d.name) });
  toastAction={ label:"Undo", fn:()=>{ const s=predictSeen[predictPeriod()]; if(s) s.dismissed=s.dismissed.filter(x=>x!==key); savePredictSeen(); if(_low && !_low.rows.includes(d)) _low.rows.push(d);
    toast=null; toastAction=null; clearTimeout(_toastT); render(); } };
  render(); clearTimeout(_toastT); _toastT=setTimeout(()=>{ toast=null; toastAction=null; softRender(); }, 5000); }
function lowWire(){ app.querySelectorAll("[data-low]").forEach(b=>{ const k=b.dataset.low;
    b.oncontextmenu=e=>e.preventDefault(); b.onpointerdown=pressStart; b.onpointerleave=pressCancel; b.onpointercancel=pressCancel;
    b.onpointerup=()=>{ pressCancel(); if(longFired) lowHold(k); };
    b.onclick=()=>{ if(longFired){ longFired=false; return; } lowTap(k); }; }); }
document.addEventListener("visibilitychange", ()=>{ if(document.hidden && _low && state.items.length && lowEnd() && !editing && !addOpen) render(); });
function predictAdd(key){ const rec=purch[key]; if(!rec) return;   // v3.00: through putItem; v3.01: the same name in any category (rec.cat is the nine-set id)
  { const r=putItem({name:rec.name, qty:rec.qty, cat:rec.cat, weight:rec.weight, sub:rec.sub}, {anyNote:true}); if(r && r.added) playPlan(true); }
  save(); predictDismiss(key);
}
function predictDismiss(key){ const period=predictPeriod();
  const s=predictSeen[period]||(predictSeen[period]={dismissed:[],hidden:false});
  if(!s.dismissed.includes(key)) s.dismissed.push(key); savePredictSeen(); renderKeepingAdd();
}

/* B5 de-duplication & merge — on-device (no AI). Clusters look-alike items by a
   token-subset rule (one name refines another, e.g. "milk" ⊆ "whole milk"), so
   variants merge but distinct products ("chicken breast" vs "turkey breast")
   don't. Proposes only; the merge is reversible via the standard Undo. */
let mergeX = {}; try{ mergeX = JSON.parse(localStorage.getItem("ml_merge_x")||"null") || {}; }catch(e){ mergeX={}; }
/* what the household said of two ingredient names ("the same" 1, "different" 0), on this phone (ml_merge_ is in both exclusion lists) */
var sameAns = {}, smartAsks = []; try{ const o=JSON.parse(localStorage.getItem("ml_merge_same")||"null"); if(o && typeof o==="object" && !Array.isArray(o)) sameAns=o; }catch(e){}
function singular(w){ if(w.length<=3) return w;
  if(w.endsWith("ss")||w.endsWith("us")) return w;                       // glass, hummus — not plurals
  if(w.endsWith("ies")&&w.length>4) return w.slice(0,-3)+"y";            // berries→berry
  if(w.endsWith("es")&&/(ch|sh|s|x|z)es$/.test(w)) return w.slice(0,-2); // boxes→box, dishes→dish
  if(w.endsWith("s")) return w.slice(0,-1);                              // chips→chip
  return w; }
function mergeTokens(name){ return (name||"").toLowerCase().replace(/[^a-z0-9%\s]/g," ").split(/\s+/).filter(Boolean).map(singular); }
function _subsetMerge(a,b){ const sa=new Set(a), sb=new Set(b);
  return [...sa].every(t=>sb.has(t)) || [...sb].every(t=>sa.has(t)); }   // one token set ⊆ the other
function mergeClusters(){
  const byCat={};
  for(const it of state.items){ if(it.checked) continue; const tok=mergeTokens(it.name); if(!tok.length) continue;
    const g=it.cat+"\u0000"+noteKey(it.note);   // v2.90: items with different notes are meant to be separate — never offered for merging
    (byCat[g]||(byCat[g]=[])).push({it, tok}); }
  const out=[];
  for(const cat in byCat){ const arr=byCat[cat], n=arr.length; if(n<2) continue;
    const parent=arr.map((_,i)=>i);
    const find=x=>{ while(parent[x]!==x){ parent[x]=parent[parent[x]]; x=parent[x]; } return x; };
    for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){ if(_subsetMerge(arr[i].tok,arr[j].tok) && !same.toldApart(arr[i].it.name, arr[j].it.name, sameAns)) parent[find(i)]=find(j); }
    const cl={};
    for(let i=0;i<n;i++){ const r=find(i); (cl[r]||(cl[r]=[])).push(arr[i]); }
    for(const r in cl){ const members=cl[r]; if(members.length<2) continue;
      const its=members.map(m=>m.it);
      const sig=its.map(i=>i.name.toLowerCase()).sort().join("|");
      if(mergeX[sig]) continue;
      const canon=members.slice().sort((a,b)=> a.tok.length-b.tok.length || a.it.name.length-b.it.name.length)[0].it;
      const nk=noteKey(its[0].note);   // v2.90: a cluster shares one note; a plain cluster keeps its pre-v2.90 sig (stored "Keep separate" stays valid)
      out.push({ sig: nk ? sig+"#"+nk : sig, cat: its[0].cat, canon:canon.name, items:its });
    }
  }
  return out;
}
function mergeCluster(sig){
  const cl=mergeClusters().find(c=>c.sig===sig); if(!cl) return;
  const prev=snapState();
  let qty=0, weight="", sub="", note="", where="", tags=[], ph="";   // v2.96 PHOTOS hook: ph
  /* v2.90: the merged item keeps the note (a cluster shares one since v2.90), the shop and the flags — it used to drop all three */
  for(const it of cl.items){ qty += (it.qty||1); if(!weight && it.weight) weight=it.weight; if(!sub && it.sub) sub=it.sub;
    if(!note && it.note) note=it.note; if(!where && it.where) where=it.where; if(!ph && it.ph) ph=it.ph; (Array.isArray(it.tags)?it.tags:[]).forEach(t=>{ if(!tags.includes(t)) tags.push(t); }); }
  const keepId=cl.items[0].id, ids=new Set(cl.items.map(i=>i.id));
  state.items = state.items.filter(i=>!ids.has(i.id));
  state.items.push({ id:keepId, name:cap(cl.canon), qty:Math.min(999,qty||1), cat:cl.cat, weight, sub, note, where, tags, ...(ph?{ph}:{}), checked:false, by:me });
  markDirty(keepId); save(); render();
  showUndo(prev, tf("Merged into {x}", { x:cap(cl.canon) }));
}
function mergeDismiss(sig){ const c=mergeClusters().find(x=>x.sig===sig);
  if(c && c.items.length===2) PLAN_APP.sameAns=same.answerSame(sameAns, c.items[0].name, c.items[1].name, false);   // the week's review does not ask again either
  mergeX[sig]=1; try{ localStorage.setItem("ml_merge_x", JSON.stringify(mergeX)); }catch(e){} render(); }
function mergeHideAll(){ for(const c of mergeClusters()) mergeX[c.sig]=1; try{ localStorage.setItem("ml_merge_x", JSON.stringify(mergeX)); }catch(e){} render(); }
/* v3.01 (U2): the messages above the list show one at a time — the first that applies, in this order — with a line under it
   saying how many more there are; tapping it shows the next. Session only (not stored). */
var _noticeAt = 0;   // var: render reads it at boot
const NEXT_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';   // v3.01 a right chevron
const BACK_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';   // v4.12 inside the round way back
const PREV_SVG = NEXT_SVG.replace('d="M9 5l7 7-7 7"', 'd="M15 5l-7 7 7 7"');   // v3.03 its mirror, a left chevron
function noticeStackHTML(cards){ const c=cards.filter(Boolean); if(c.length<2) return c.join("");
  const i=((_noticeAt % c.length)+c.length) % c.length, more=c.length-1;
  return c[i] + `<button class="noticemore" id="noticeNext">${more===1 ? t("1 more message") : tf("{n} more messages", { n:more })} <span aria-hidden="true">${NEXT_SVG}</span></button>`; }
function mergeCardHTML(){
  const cls=mergeClusters(); if(!cls.length) return "";
  const rows=cls.slice(0,2).map(c=>`<div class="mergerow">
      <div class="mergerow-txt"><span class="mergerow-names">${esc(c.items.map(i=>cap(i.name)).join(", "))}</span><span class="mergerow-into">→ ${esc(cap(c.canon))}</span></div>
      <div class="mergerow-btns"><button class="merge-go" data-merge-go="${esc(c.sig)}">${t("Merge")}</button><button class="merge-x" data-merge-x="${esc(c.sig)}" aria-label="${t("Keep separate")}">×</button></div>
    </div>`).join("");
  return `<div class="predict mergecard">
    <div class="predict-top"><span class="predict-ttl">🔀 ${t("Possible duplicates")}</span><button class="predict-why" data-merge-hide>${t("Not now")}</button></div>
    <div class="mergelist">${rows}</div>
  </div>`;
}
/* v2.45 the language. English by default; French is chosen in Settings › Appearance. var: renders read it at boot */
var appLang = (()=>{ try{ const v=localStorage.getItem("ml_lang"); return LANGS.some(l=>l.code===v) ? v : "en"; }catch(e){ return "en"; } })();   // v2.55 any language in LANGS
try{ document.documentElement.lang = appLang; }catch(e){}
function t(s){ return tr(appLang, s); }
function tf(s, v){ return trf(appLang, s, v); }
/* v2.45 a category's name as shown: a built-in name in the language chosen, a name the household typed as typed.
   Display only — the stored label is never changed. */
function catLabel(c){ if(!c) return ""; const l=c.label||"";
  if(DEFAULT_CATS.some(d=>d.id===c.id && d.label===l) || CATS13.some(d=>d.id===c.id && d.label===l) || (!c.id && l==="Buy again")) return t(l);
  return l; }
function dateLoc(){ return langOf(appLang).locale; }   // v2.55 from LANGS (English: undefined, the phone's own)
applyTheme();
let shopMode = localStorage.getItem("ml_shop")==="1";   // v1.09 restore the shopper's lens on relaunch
/* v1.87: the "lists" mode key is retired with the page — settings stored under it are simply unused. */
function optMode(){ return shopMode ? "shop" : "plan"; }
let _prevPlanned=null, _prevChecked=null;
let _cartPending = 0;   // items mid-flight to the cart — counted in the badge only once the flyer lands (bumpCart)
function cartCount(){ return Math.max(0, state.items.filter(i=>i.checked).length - _cartPending); }
/* v2.16: keep the screen awake while the cart has something in it (v3.78: and while a recipe timer counts or rings, on any page), so the phone does not dim and lock mid-aisle
   (Settings › Sound › Keep screen on, on unless switched off). The browser drops the lock whenever the app is
   hidden; it is asked for again when the app comes back. Refused or unsupported: nothing happens. */
let _wl=null, _wlAsking=false;
function regNowPref(){ try{ return localStorage.getItem("ml_regnow")!=="0"; }catch(e){ return true; } }   // v2.90 (the household): new items from + become Regulars at once (default on)
function wakePref(){ try{ return localStorage.getItem("ml_wakelock")!=="0"; }catch(e){ return true; } }
function wakeWanted(){ try{ return wakePref() && configured && !!me && ((!optOpen && view!=="plan" && cartCount()>0) || (!optOpen && view==="plan" && recipeAwake()) || planTimersAwake()) && document.visibilityState==="visible"; }catch(e){ return false; } }
function screenKept(){ return wakePref() && wakeLockSupported(); }   // v3.88: Cook view says so only when it is asked for
function syncWakeLock(){ try{
  const want=wakeWanted();
  if(want && !_wl && !_wlAsking && wakeLockSupported()){ _wlAsking=true;
    requestWakeLock().then(l=>{ _wlAsking=false; _wl=l; l.addEventListener("release", ()=>{ if(_wl===l) _wl=null; });
      if(!wakeWanted()){ _wl=null; l.release().catch(()=>{}); } }).catch(()=>{ _wlAsking=false; }); }
  else if(!want && _wl){ const l=_wl; _wl=null; l.release().catch(()=>{}); }
}catch(e){} }
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="visible") syncWakeLock(); });
/* v2.11: the count is drawn INSIDE the cart's SVG at the household's own coordinates (x 57.24, baseline 42,
   35 units; "+" at 77,29 in 20 units) — an HTML label positioned by percentages over the icon landed in a
   different place on the phone than in the drawing, because font metrics differ between devices. */
/* v2.12: past 99 the "99" stays exactly where any count sits — 35 units, centred on x 57.24 — and a bigger
   raised "+" (26 units) follows it (the household chose option A, with the 99 centred). v2.11 pinned the +
   at (77,29), which landed on the second 9. "99" and "+" are one text chunk (the + has only dy), centred at
   57.24 + half the +'s advance: in Outfit 800, "99" at 35 is 40.53 wide and "+" at 26 is 14.86, so the
   chunk centre is 57.24 + 7.43 = 64.67 and the 99 spans 36.97–77.51. The + reaches past the drawing's
   right edge (x 90), so the nav cart's svg shows overflow. */
function cartNumHTML(n){ return n>99 ? '<tspan x="64.67" y="42">99<tspan class="cartplus" dy="-12">+</tspan></tspan>' : String(n); }
function cartBadgeHTML(iconHTML){
  return `<span class="cartwrap" id="cartWrap">${iconHTML.replace('</svg>', `<text class="cartnum" id="cartNum" x="57.24" y="42" text-anchor="middle">${cartNumHTML(cartCount())}</text></svg>`)}</span>`;
}
// A22 shared glyphs + bottom-nav builder (Lists left · "N left" | divider | Cart, grouped right)
const CART_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1.6"/><circle cx="18" cy="21" r="1.6"/><path d="M2.5 3h2l2.2 12.4a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L21.5 7H6"/></svg>';
// A27 bottom-nav cart: the app cart with an OPEN top (no top rail) and scaled up, so the
// in-cart count sits inside the open basket with even spacing and fits double-digit numbers (matches the reference art)
/* v2.10: the household's own cart drawing (100×90), drawn in currentColor so it follows the theme and the
   active tab. Its paths are untouched; the viewBox is cropped to the drawing (10 10 80 72) so the cart
   fills the icon instead of its margins. The count sits in the open basket between the walls (.cartnum). */
const CART_NAV_SVG = '<svg width="29" height="26" viewBox="10 10 80 72" aria-hidden="true"><path d="M14 14 H24 L35.47 60 H79 L85.48 34" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="41.23" cy="76" r="6" fill="currentColor"/><circle cx="73.23" cy="76" r="6" fill="currentColor"/></svg>';
// v1.81 the switcher's chevron. Drawn, not typed: U+2304 is not in the self-hosted Outfit subset, so
// the character renders as blank — and there is no web font to fall back to in an offline PWA.
const CHEV_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
const CHEV_BIG_SVG = CHEV_SVG.replace('width="11" height="11"', 'width="17" height="17"');   // v2.12 the title's chevron, bigger
const GEAR_SVG = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
const CAL_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
/* v2.12: the bar's Plan and Settings marks are drawn the same size as the cart — 26px tall, their viewBoxes
   cropped to the drawing so the mark (not its margin) fills the box — so all three labels sit on one line. */
/* v2.14: one line weight across the bar. Each mark is drawn in its own units, so the same kind of stroke-width
   attribute renders at different widths: the cart 6 × 26/72 = 2.17px, the calendar 1.9 × 26/20 = 2.47px (the
   household: "plan looks thicker") and the gear 1.8 × 26/27 = 1.73px. NAV_LINE_PX is the cart's; the other two
   are given the attribute that renders at exactly it. (Settings › Line weight is for the item drawings only.) */
const NAV_LINE_PX = 6 * 26 / 72;
const BOOK_NAV_SVG = `<svg class="navico" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.500C10 5 7.500 4.500 4 4.500v14c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2v-14c-3.500 0-6 .5-8 2zM12 6.500v14"/></svg>`;
const CAL_NAV_SVG = CAL_SVG.replace('width="20" height="20" viewBox="0 0 24 24"', 'class="navico" width="26" height="26" viewBox="2 2 20 20"')
  .replace('stroke-width="1.9"', `stroke-width="${(NAV_LINE_PX * 20 / 26).toFixed(4)}"`);
/* v2.13: the gear's viewBox is the whole 24-unit canvas plus a margin — v2.12 cropped it to 21.8 units and
   the stroke at the teeth was cut off, and the gear read bigger than the cart and the calendar. */
const GEAR_TOP_SVG = GEAR_SVG.replace('width="21" height="21" viewBox="0 0 24 24"', 'width="26" height="26" viewBox="-1.5 -1.5 27 27"')
  .replace('stroke-width="1.8"', `stroke-width="${(NAV_LINE_PX * 27 / 26).toFixed(4)}"`);
/* v1.82: ⋯ is not in the self-hosted Outfit subset and would render as nothing, so the three dots are drawn. */
const PLUS_NAV_SVG = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
/* the round + on Shop: Type opens the add sheet with the keyboard up, Talk the box to dictate in (on an iPhone with the keyboard's own
   microphone: a Home Screen app cannot listen by itself), Photo a picture read as a list */
const ADD_WORD = { type:"Type", talk:"Talk", photo:"Photo", plan:"Plan the week", din:"Single meal", occ:"Occasion", list:"Add to list", fill:"Fill my week", reuse:"Copy a week", save:"Save week", share:"Share week", clear:"Clear week" };
const plusOn = () => srchAlign()==="bar";   // the round + is beside the bar (Advanced look › + button); over the list it is the wide one, on Shop only
function addFace(k){ return k==="occ" ? OCC_STAR(33) : k==="type" ? ICO('<rect x="2.5" y="6" width="19" height="12.5" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M8 14.5h8"/>',33) : k==="talk" ? MIC_SVG(33) : k==="photo" ? CAMERA_SVG(33)
  : k==="din" ? ICO('<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 12.5V21M17 21V3c-2.5 1.5-3.5 4.5-3.5 7.500 0 2 1.5 3 3.5 3"/>',33) : k==="fill" ? ICO('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M8.5 14l2.5 2.5 4.5-5"/>',33)
  : k==="list" ? ICO('<path d="M3 4h3l3 11h10l2-7"/><circle cx="10" cy="19" r="1.4"/><circle cx="18" cy="19" r="1.4"/><path d="M14.5 3v6M11.5 6h6"/>',33) : k==="reuse" ? COPY_WK_SVG(33)
  : k==="plan" ? ICO('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M8 14h3M13.500 14h3M8 17.300h3"/>',33) : k==="save" ? SAVE_SVG(31) : k==="share" ? ICO('<path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8"/>',32) : k==="clear" ? ICO('<circle cx="12" cy="12" r="8.500"/><path d="M9 9l6 6M15 9l-6 6"/>',33)
  : ICO('<path d="M12 8c-2-2.5-7-2-7 3.5C5 16 8 20.5 10 20.5c1 0 1.300-.5 2-.5s1 .5 2 .5c2 0 5-4.500 5-9C19 6 14 5.500 12 8zM12 8c0-2 1-4 3-4.500"/>',33); }
const addWord = k => t(ADD_WORD[k]), addWays = pg => addOrder(pg).map(k=>({ k, word:addWord(k), face:addFace(k) }));
const FAN_ARROWS = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5"/></svg>`;
const shopWay = k => k==="type" ? openAdd() : k==="talk" ? openVoice() : smartPhoto();
function wireShopPlus(b){ wirePlus(b, { t, x:PLUS_NAV_SVG, buzz:()=>vibrate(10), quick:()=>quickWay("shop", addWays("shop"), shopWay),
  open:kbd=>openFan({ t, kbd, from:"shopAddFab", name:t("Add items"), pg:"shop", ways:addWays("shop"), act:shopWay, x:PLUS_NAV_SVG, arrows:FAN_ARROWS }) }); }
/* Plan's + (O, 27 December 2026). On Recipes it has the same three as Shop (O's pick: "talk, type, photo same as shop"): Type is the one page where a dish, a link or a whole recipe goes,
   Talk fills that page with what is said, Photo reads a page or a card. For the day being picked for, when there is one. On Week it has the week's own actions
   (O picked them from four, 27 December 2026): they took the place of the two buttons over the bar and of Reuse in the ⋯, and the number on the + is what is new for the list. */
function planWay(k){ const day = planForDay || (planWeek===0 ? dayKey(new Date()) : dayKey(weekStart(planWeek))), y = window.scrollY; planView="recipes";
  if(k==="type"){ webOpen("", { y }); return; }
  if(k==="talk"){ if(useDictation() && talkRecOn()) openTalk(Object.assign(Object.create(TALK_APP), { words:(x, cut)=>webSay(x, { y, cut }), keyboard:()=>webOpen("", { y, say:true }) })); else webOpen("", { y, say:true }); return; }
  /* fan: opened from the +, so Back is where the + was pressed (O, 27 December 2026). Picking for a day, the week is behind the page, as before; Recipes keeps what was searched and filtered */
  batchGet().catch(()=>{});   // v4.05: several photos have a page of their own (js/batch.js), fetched while the photos are being chosen
  const asRecipe = files=>{ if(planAdd) return; if(files.length>1){ batchFiles(files, y); return; } const file=files[0], cols=recipesColl(),  pick=planForDay; if(pick){ planForDay=""; planView="week"; } planAdd=newPlanAdd(day, "recipe"); planAdd.pick=pick; planAdd.fan={ y }; planAdd.cols=cols; planPhotoRead(file); };
  if(planForDay){ photoFrom("Photo of a recipe", asRecipe, true); return; }   // picking a dish for a day: it is a recipe
  missGet().catch(()=>{}); photoFrom("Photo", files=>{ if(!planAdd) photoSort(files, { page:"recipes", y, recipe:asRecipe, list:smartRead, receipt:rcRead }, ()=>asRecipe(files)); }, true, PHOTO_SUB); }
function planFanBack(){ const a=planAdd; planAdd=null; if(a.pick) planForDay=a.pick; planView="recipes"; render(); window.scrollTo(0, a.fan.y); }
/* the count on the +: the shown week's items that are not on the list yet */
const weekNew = WS => WS && WS.meals && WS.rows ? WS.newN : 0;
/* v4.11 (O, from the mock-up "Market List all changes"): three things first: Plan the week, Add to list, Single meal. Plan the week opens the week's own five in the
   same place, and nothing stands under the week's days any more. A week with nothing in it has nothing to save, share or clear; one that has passed can't be filled or copied into. */
function weekWays(){ const n=weekNew(planWeekStatus(planWeek)), next=fillFree()[0];
  return addWays("week").filter(w=>w.k!=="plan" || weekIn().length).map(w=>Object.assign(w, { more:w.k==="plan", tag:w.k==="list" && n ? tf("{n} new", { n }) : w.k==="din" && next && planWeek>=0 ? new Date(next+"T00:00:00").toLocaleDateString(dateLoc(), { weekday:"short" }).replace(/\.$/,"") : "" })); }
function weekIn(){ const free=fillFree().length, gone=planWeek<0, any=planWeekCount(planWeek), one=(k, tag)=>({ k, word:addWord(k), face:addFace(k), tag:tag||"", cls:k==="clear" ? "del" : "" });
  return [...(gone ? [] : [one("fill", free ? tf("{n} free", { n:free }) : ""), ...(planReuseHas(planWeek) ? [one("reuse")] : [])]), ...(any ? [one("save"), one("share"), ...(gone ? [] : [one("clear")])] : [])]; }
function weekPlanFan(kbd){ openFan({ t, kbd, from:"planAddFab", name:t("Plan the week"), still:true, back:()=>weekFan(true), ways:weekIn(), act:weekWay, x:PLUS_NAV_SVG }); }
function weekFan(kbd){ openFan({ t, kbd, from:"planAddFab", name:t("Plan the week"), pg:"week", ways:weekWays(), act:weekWay, x:PLUS_NAV_SVG, arrows:FAN_ARROWS }); }
function weekWay(k, kbd){ const next=fillFree()[0]; let day=next;
  if(k==="plan"){ weekPlanFan(kbd); return; }
  if(k==="din"){ if(!day){ day=dayKey(new Date()); planWeek=0; }   // no dinner is free in the shown week: today
    planPickFor(day, !!next); }
  else if(k==="list"){ const WS=planWeekStatus(planWeek); if(weekNew(WS) || WS.home) whichList(weekNew(WS) || WS.home, weekLabel(planWeek), planWeekToList); /* something is probably at home: only the review shows it, to tick */ else showToast(planWeekCount(planWeek) ? "Everything is on the list already" : "Nothing is planned in this week yet"); }
  else if(k==="occ"){ const ks=planWeekKeys(planWeek), t0=dayKey(new Date()); occNew(ks.find(d=>d>t0)||t0); }
  else if(k==="fill"){ if(next) fillOpen(); else showToast("Every dinner is planned"); }
  else if(k==="reuse"){ planWeekOpen="reuse"; render(); }
  else if(k==="save") weekSaveOpen();
  else if(k==="share") weekShare();
  else if(k==="clear") weekClear(); }
function weekSaveOpen(){ planWeekOpen="name"; render(); const f=app.querySelector("#pwName"); if(f){ f.focus({ preventScroll:true }); try{ f.select(); }catch(e){} } }
function weekClear(){ const prev=snapState(); planClearWeek(planWeek); showUndo(prev, t("Week cleared")); }
function wirePlanPlus(b){ if(planView!=="recipes"){ wirePlus(b, { t, x:PLUS_NAV_SVG, buzz:()=>vibrate(10), quick:()=>quickWay("week", weekWays(), weekWay), open:weekFan }); return; }
  wirePlus(b, { t, x:PLUS_NAV_SVG, buzz:()=>vibrate(10), quick:()=>quickWay("plan", addWays("plan"), planWay),
    open:kbd=>openFan({ t, kbd, from:"planAddFab", name:t("Add recipe"), pg:"plan", ways:addWays("plan"), act:planWay, x:PLUS_NAV_SVG, arrows:FAN_ARROWS }) }); }
/* a photo of a list or of a receipt: Camera, Photo library, File, in that order (js/photoask.js) */
const PHOTO_SUB = "A list, a recipe, a receipt or your fridge";
function photoFrom(title, got, many, sub){ askPhoto({ t, title, sub, many, pick:pickFile, iphone:isAppleMobile(), icons:{ camera:CAMERA_SVG(22), library:IMAGE_SVG(22), file:FILE_SVG(22) }, got, wrong:()=>showToast("That file isn't a picture. Choose a photo or a screenshot.") }); }
function bottomNav(o){
  // v1.16 three tabs: Lists · Shop (middle, cart) · Settings (right). Adding is the floating "+ Add" pill.
  // v1.87 three tabs again: the Lists page is gone (the title's switcher replaced it) — Plan · Shop · Settings.
  // v3.96 (O, from the three dots mock-ups: 9) two: Settings is behind the gear of Shop and Plan (openSettings). On Settings neither is lit, and its ‹ goes back.
  /* o.plus: the round + beside the bar, on Shop and on Plan (its id, and o.plusName what it does). It is a child of the bar, so nothing has to measure where it goes and it cannot come loose from it
     (the pill over the list could: lesson 104). */
  /* v4.11 (O, from the mock-up: "One home week"): three tabs. Recipes and Week were a switch at the top of Plan; the order is this person's (Advanced look, Bars) */
  const on = o.planActive ? (planView==="recipes" ? "recipes" : "week") : o.cartActive ? "shop" : "", here = !!o.planActive, sfx = o.planId==="planNavS" ? "S" : "";
  const b = { recipes:`<button class="navbtn ${on==="recipes"?'active':''}" id="${here ? "pvRecipes" : o.planId}"${on==="recipes"?' aria-current="page"':''}>${BOOK_NAV_SVG}<span>${t("Recipes")}</span></button>`,
    week:`<button class="navbtn ${on==="week"?'active':''}" id="${here ? "pvWeek" : "weekNav"+sfx}"${on==="week"?' aria-current="page"':''}>${CAL_NAV_SVG}<span>${t("Week")}</span></button>`,
    shop:`<button class="navbtn ${on==="shop"?'active':''}" id="${o.cartId}"${on==="shop"?' aria-current="page"':''}>${cartBadgeHTML(CART_NAV_SVG)}<span>${t("Shop")}</span></button>` };
  return `<nav class="bottomnav tabs3${o.plus?" withplus"+(addSide()==="l"?" plusl":""):""}" id="bottomnav">
    ${tabOrder().map(k=>b[k]).join("")}${o.plus?`
    <button class="navplus" id="${o.plus}" aria-label="${o.plusName}" aria-haspopup="dialog">${PLUS_NAV_SVG}${o.plusN?`<span class="plusn" aria-hidden="true">${o.plusN>99?"99+":o.plusN}</span>`:""}</button>`:""}
  </nav>`;
}
const TAB_NAME = { recipes:"Recipes", week:"Week", shop:"Shop" };
function tabOrder(){ let a=[]; try{ a=String(localStorage.getItem("ml_tabs")||"").split(","); }catch(e){} a=a.filter((k,i)=>TAB_NAME[k] && a.indexOf(k)===i); return a.concat(Object.keys(TAB_NAME).filter(k=>!a.includes(k))); }
function tabUp(k){ const a=tabOrder(), i=a.indexOf(k); if(i<1) return; a.splice(i,1); a.splice(i-1,0,k); try{ localStorage.setItem("ml_tabs", a.join(",")); }catch(e){} render(); }
function tabOrdHTML(){ return `<div class="addord">${tabOrder().map((k,i)=>`<div><b>${i+1}</b><span>${t(TAB_NAME[k])}</span><button class="pbbtn" data-opt-tabup="${k}" aria-label="${esc(tf("Move {x} up", { x:t(TAB_NAME[k]) }))}"${i?"":" disabled"}>${PB_UP_SVG}</button></div>`).join("")}</div>`; }
const tabNow = () => optOpen ? "" : view==="plan" ? (planView==="recipes" ? "recipes" : "week") : "shop";
var _tabY = {};   // how far down Recipes and Week each were, this visit
/* a tab was pressed. Recipes and Week are one page of the app underneath, each with its own place */
function goTab(k){ const from=tabNow(), y=window.scrollY||0; if(from==="recipes" || from==="week") _tabY[from]=y;
  if(k==="shop"){ gotoPage(1); return; } if(k==="week"){ if(planView==="recipes"){ planPickDone(); } } else if(planView!=="recipes" || planForDay){ planView="recipes"; planForDay=""; planSeq=false; planSwap=null; recipesReset(); }
  const to=from===k ? 0 : _tabY[k]||0; if(from==="recipes" || from==="week"){ closeFan(); closePhotoAsk(); render(); window.scrollTo(0, to); } else { _pageY[0]=to; gotoPage(0); } }
// A22 fly a live clone of the just-checked tile along a smooth downward arc into the cart
let _flyLast = 0;
/* v3.58 (the household): "Fly to cart" — off, fast, normal or slow, per phone (ml_fly). Unset, it is normal and still follows the
   phone's Reduce Motion, as before; a speed picked by hand plays anyway. */
function flyPref(){ try{ const v=localStorage.getItem("ml_fly"); return ["off","fast","normal","slow"].includes(v) ? v : ""; }catch(e){ return ""; } }
const FLY_SPEED = { fast:0.6, normal:1, slow:1.6 };
function flyItemToCart(srcEl, it){
  try{
    const fp=flyPref(); if(fp==="off") return false;
    if(!fp && matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    const cartEl = document.querySelector("#cartWrap") || document.querySelector("#cartNav,#cartNavL");
    if(!srcEl || !cartEl) return false;
    const s = srcEl.getBoundingClientRect(), c = cartEl.getBoundingClientRect();
    const clone = srcEl.cloneNode(true);
    clone.classList.add("tilefly");
    clone.removeAttribute("id");
    /* v3.58: fixed here, not only by .tilefly — a tile with an aisle number is position:relative (.pill:has(.paisle), v2.34), which
       out-weighs .tilefly, so its copy flew from the end of the page, out of sight */
    clone.style.position = "fixed";
    clone.style.left = s.left+"px"; clone.style.top = s.top+"px";
    clone.style.width = s.width+"px"; clone.style.height = s.height+"px";
    const P0 = { x:s.left+s.width/2, y:s.top+s.height/2 };
    const P2 = { x:c.left+c.width/2, y:c.top+c.height/2 };
    // stagger rapid taps so they queue one-after-another (~90ms apart)
    const now = performance.now();
    const at = Math.max(now, _flyLast + 90);
    _flyLast = at;
    const k = FLY_SPEED[fp||"normal"] || 1;
    setTimeout(()=>launchTileFlyer(clone, P0, P2, k), at-now);
    return true;
  }catch(e){ return false; }
}
function launchTileFlyer(clone, P0, P2, k){ k = k || 1;
  document.body.appendChild(clone);
  // control point stays between the tile and the cart — a gentle sideways bow, never rising above the start
  const dx=P2.x-P0.x, dy=P2.y-P0.y;
  const P1 = { x:P2.x + Math.max(30, Math.abs(dx)*0.22), y:P0.y + dy*0.28 };   // bow out to the right, then sweep into the cart
  const N = 20, frames = [];
  for(let k=0;k<=N;k++){ const t=k/N, mt=1-t;
    const x = mt*mt*P0.x + 2*mt*t*P1.x + t*t*P2.x;
    const y = mt*mt*P0.y + 2*mt*t*P1.y + t*t*P2.y;
    const sc = 1 - 0.72*t;                      // full tile → ~0.28 as it drops into the cart
    const op = t>0.8 ? Math.max(0,(1-t)/0.2) : 1;
    frames.push({ transform:`translate(${(x-P0.x).toFixed(1)}px,${(y-P0.y).toFixed(1)}px) scale(${sc.toFixed(3)})`, opacity:op });
  }
  const anim = clone.animate(frames, { duration:Math.round(728*k), easing:"cubic-bezier(.4,0,.2,1)" });  // 30% slower · v3.58: × the speed picked
  let fired = false;
  const done = ()=>{ if(fired) return; fired = true; clone.remove(); bumpCart(); };
  anim.onfinish = done; anim.oncancel = done;
  setTimeout(done, Math.round(940*k));   // safety net if WAAPI events don't fire
}
function bumpCart(){
  if(_cartPending>0) _cartPending--;                    // this flyer has landed — now count it in the badge
  const cart = document.querySelector("#cartWrap");
  const cnum = cart && cart.querySelector(".cartnum");
  if(cnum){ cnum.innerHTML = cartNumHTML(cartCount());
    cnum.classList.remove("pop"); void cnum.offsetWidth; cnum.classList.add("pop"); setTimeout(()=>cnum.classList.remove("pop"), 1000); }
  if(cart){ cart.classList.remove("cartpop"); void cart.offsetWidth; cart.classList.add("cartpop"); setTimeout(()=>cart.classList.remove("cartpop"), 1000); }
  if(cart) sparkleCart(cart);
  playCartSound();
  document.querySelectorAll(".sb-incart").forEach(el=>{
    el.classList.remove("cartpulse"); void el.offsetWidth; el.classList.add("cartpulse");
    setTimeout(()=>el.classList.remove("cartpulse"), 460);
  });
}
function sparkleCart(cart){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const n = 6;
  const r = cart.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  for(let i=0;i<n;i++){
    const a = (Math.PI*2*i)/n + (Math.random()-0.5)*0.6;
    const dist = 16 + Math.random()*16;
    const s = document.createElement("span");
    s.className = "spark"; s.textContent = "✧";
    s.style.color = "#F2F6EE";
    s.style.left = cx+"px"; s.style.top = cy+"px";
    s.style.fontSize = (12*(0.72 + Math.random()*0.56)).toFixed(0)+"px";
    s.style.setProperty("--dx", (Math.cos(a)*dist).toFixed(1)+"px");
    s.style.setProperty("--dy", (Math.sin(a)*dist).toFixed(1)+"px");
    document.body.appendChild(s);
    setTimeout(()=>s.remove(), 700);
  }
}
function playCartSound(){
  try{
    if(!window.__cartActx) window.__cartActx = new (window.AudioContext||window.webkitAudioContext)();
    const ctx = window.__cartActx;
    if(ctx.state==="suspended") ctx.resume();
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(660, t);
    o.frequency.exponentialRampToValueAtTime(1180, t+0.09);
    const vol = (60/100)*0.25;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t+0.22);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t+0.24);
  }catch(e){}
}
let sorts = {}; try{ sorts = JSON.parse(localStorage.getItem("ml_sorts")||"null") || {}; }catch(e){ sorts={}; }
const _legacySort = localStorage.getItem("ml_sort")||"cat";
/* v4.11: ml_sort (one sort for every page, before v0.68) still travels in old styles, so what this phone uses is written down once, and ml_sort is not read after that */
/* v4.11: grouped by category, a list was by category whatever this said, and A to Z only within each; AI is part of Aisle order. Once per phone */
if(sorts.v!==2){ const as = v => localStorage.getItem("ml_caton")!=="0" || !["ai", "location", "alpha"].includes(v) ? "cat" : v==="ai" ? "location" : v;
  sorts = { shop:as(sorts.shop||_legacySort), plan:as(sorts.plan||_legacySort), v:2 }; try{ localStorage.setItem("ml_sorts", JSON.stringify(sorts)); }catch(e){} }
function sortModeFor(){ const v=sorts[optMode()]||_legacySort; return v==="auto"?"cat":v; }
function setSort(m){ sorts[optMode()]=m; localStorage.setItem("ml_sorts", JSON.stringify(sorts)); render(); }
let displays = {}; try{ displays = JSON.parse(localStorage.getItem("ml_displays")||"null") || {}; }catch(e){ displays={}; }
/* v1.43 item 4: "List" is gone as a separate mode — a 1-column Large tile renders identically
   (see lineList()), so fold any stored "list" choice into large·1 rather than stranding it. */
(function(){ let ch=false;
  Object.keys(displays).forEach(k=>{ if(displays[k]==="list"){ displays[k]="large"; ch=true; } });
  /* ml_largecols is a SEPARATE global preference (default 3). Forcing it to 1 unconditionally is the
     point: anyone who had ever nudged the Large column count would otherwise have their List silently
     become a 3- or 4-column grid. They were not using Large, so its remembered count is the thing to lose. */
  if(ch){ localStorage.setItem("ml_displays", JSON.stringify(displays));
    localStorage.setItem("ml_largecols","1"); } })();
/* v2.58: one tile system — Small tiles are gone. Once per phone (ml_nosmall), the column count the Shop page showed
   is kept: a small-tile phone carries its small column count into ml_largecols, then every non-large display becomes large. */
(function(){ try{ if(localStorage.getItem("ml_nosmall")==="1") return;
  const L=["large","grid3","grid4","grid5"], wasSmall=!L.includes(displays.shop);
  if(wasSmall){ const v=parseInt(localStorage.getItem("ml_smallcols")||"0",10); localStorage.setItem("ml_largecols", String((v>=0&&v<=6)?v:0)); }
  ["shop","plan"].forEach(k=>{ if(!(k in displays)) displays[k]=undefined; });
  Object.keys(displays).forEach(k=>{ if(!L.includes(displays[k])) displays[k]="large"; });
  localStorage.setItem("ml_displays", JSON.stringify(displays)); localStorage.setItem("ml_nosmall","1"); }catch(e){} })();
// v1.27 display model: List / Large Tile (2–6 cols) / Small Tile flow + independent Category / Subcategory toggles
function dispBase(){ const d=displays[optMode()];
  if(d==="list") return "list";
  return "large"; }                                   // v2.58: Small tiles are gone — everything else is large
function largeCols(mode){ const d=displays[mode||optMode()];
  if(d==="grid3") return 3; if(d==="grid4") return 4; if(d==="grid5") return 4;
  const v=parseInt(localStorage.getItem("ml_largecols")||"0",10);
  return (v>=0&&v<=6) ? Math.min(v,4) : 0; }   // v1.39: 0 = variable width (tiles size to the word), 1..4 = fixed columns; v3.24: 5 and 6 across are no longer offered — a phone set to them shows 4
/* v3.24: Show all info — every tile at its full size (the whole note, the full icon). A LOOK, like Tiles across, so it is
   deliberately NOT in APP_EXCLUDE. */
function tileAll(){ try{ return localStorage.getItem("ml_tileall")==="1"; }catch(e){ return false; } }
function setTileAll(on){ try{ if(on) localStorage.setItem("ml_tileall","1"); else localStorage.removeItem("ml_tileall"); }catch(e){} render(); }
/* v4.11 (O, from the mock-up: a button on the list that says how it is sorted): Categories, Aisle order or A to Z. The last two are one run of tiles, whatever Group by
   category says; Categories follows that switch, as before. Aisle order needs a shop: at home the list is by category until you are in one. */
function displayFor(){ return catOn && sortNow()==="cat" ? "cat" : "flat"; }
function sortNow(){ const m = sortModeFor(); return m==="alpha" ? "alpha" : m==="location" && locActive() ? "location" : "cat"; }
/* Aisle order is one choice for what were two, Location and AI: the shop's own aisle map if there is one, else the order things were ticked there, else the built-in one */
function sortRun(){ const m = sortNow(); return m==="location" && !shopMap((activeStore()||{}).id) && aiSortOK() && aiSeenCount()>0 ? "ai" : m; }
const SORT_NAME = { cat:"Categories", location:"Aisle order", alpha:"A to Z" };
var sortOpen = false;   // the button's menu
function sortBarHTML(){ const now = sortNow(), st = locActive() ? activeStore() : null;
  return `<div class="lbar"><span class="lbsort"><button class="lbbtn" id="lsBtn" aria-haspopup="menu" aria-expanded="${sortOpen}" aria-label="${esc(tf("Sorted by {x}, change", { x:t(SORT_NAME[now]) }))}">${t(SORT_NAME[now])}<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button>${sortOpen ? `<span class="lbbg" id="lsBg"></span><span class="lbmenu" role="menu" aria-label="${t("Sort")}">${["cat", "location", "alpha"].map(k=>`<button role="menuitemradio" data-lsort="${k}" aria-checked="${k===now}"${k==="location" && !st ? " disabled" : ""}><span>${t(SORT_NAME[k])}${k==="location" ? `<small>${st ? esc(storeName(st)) : t("When you’re in a shop")}</small>` : ""}</span>${k===now ? LOW_TICK : ""}</button>`).join("")}</span>` : ""}</span></div>`; }
function wireSortBar(){ const b=app.querySelector("#lsBtn"); if(b) b.onclick=()=>{ sortOpen=!sortOpen; render(); }; const g=app.querySelector("#lsBg"); if(g) g.onclick=()=>{ sortOpen=false; render(); };
  app.querySelectorAll("[data-lsort]").forEach(b=>b.onclick=()=>{ sortOpen=false; setSort(b.dataset.lsort); }); }
/* v3.92 (O's ask): the recipes have the same five layouts as the tiles on Shop, and a switch says whether the two differ. They do until it is turned
   off: a phone that has touched neither key shows its recipes two across, as before. Both are part of the LOOK, so neither is in APP_EXCLUDE:
   ml_rcpcols (0 variable, 1 list, 2 to 4 across; nothing stored = 2) and ml_looksame ("1" = the recipes follow Shop's tiles; Plan's own pick is kept). */
function looksApart(){ try{ return localStorage.getItem("ml_looksame")!=="1"; }catch(e){ return true; } }
function setLooksApart(on){ try{ if(on) localStorage.removeItem("ml_looksame"); else localStorage.setItem("ml_looksame","1"); }catch(e){} render(); }
function recipeOwnCols(){ let v=null; try{ v=localStorage.getItem("ml_rcpcols"); }catch(e){} return /^[0-4]$/.test(v||"") ? +v : 2; }
function recipeCols(){ return looksApart() ? recipeOwnCols() : largeCols("shop"); }
function lineList(){ return dispBase()==="list" || (dispBase()==="large" && largeCols()===1); }   // v1.43 item 4: large·1 renders as the old List
/* v1.43 item 4: large·1 must NOT also emit `gridmode grid1` — the list layout and the 1-column grid
   would fight over the same rows. 0 → no gridmode class → natural flow (variable width). */
function gridCols(){ return (dispBase()==="large" && largeCols()>1) ? largeCols() : 0; }
let _co=localStorage.getItem("ml_caton"); let catOn = _co===null ? true : _co==="1";
let _so=localStorage.getItem("ml_subon"); let subOn = _so===null ? false : _so==="1";
function setCatOn(v){ catOn=!!v; localStorage.setItem("ml_caton", catOn?"1":"0"); render(); }
function setSubOn(v){ subOn=!!v; localStorage.setItem("ml_subon", subOn?"1":"0"); render(); }
function setDispBase(b){ displays[optMode()]=b; localStorage.setItem("ml_displays", JSON.stringify(displays)); render(); }
// v1.16 two independent icon switches — category icons (emoji AND images) and item emojis.
let _emojiCat = localStorage.getItem("ml_emoji_cat");
let _emojiItem = localStorage.getItem("ml_emoji_item");
(function(){ const old=localStorage.getItem("ml_emoji"); if(old!==null){ if(_emojiCat===null) _emojiCat=old; if(_emojiItem===null) _emojiItem=old; } })();   // migrate the old single toggle
function catEmojiOn(){ return _emojiCat===null ? true : _emojiCat==="1"; }
function itemEmojiOn(){ return _emojiItem===null ? true : _emojiItem==="1"; }
function setCatEmoji(on){ _emojiCat = on?"1":"0"; localStorage.setItem("ml_emoji_cat", _emojiCat); render(); }
function setItemEmoji(on){ _emojiItem = on?"1":"0"; localStorage.setItem("ml_emoji_item", _emojiItem); render(); }
/* v3.02 (U1, the household's four): a quick look sets tiles across and item icons — nothing else (v3.24: icon size is gone).
   v3.26: a quick look is a name for 1–4 across; it no longer touches item icons (they differed from the number buttons). */
/* v4.11: the two rows of Regulars in Look, each choice with a small picture */
const REG_PIC = { flow:[[0,0,14,7],[16,0,9,7],[27,0,9,7],[0,10,10,7],[12,10,18,7],[0,20,20,7],[22,20,10,7]], list:[[0,1,36,5],[0,9,36,5],[0,17,36,5],[0,25,36,3]], two:[[0,0,17,8],[19,0,17,8],[0,10,17,8],[19,10,17,8],[0,20,17,8],[19,20,17,8]], three:[[0,0,11,13],[13,0,11,13],[26,0,10,13],[0,15,11,13],[13,15,11,13],[26,15,10,13]],
  icons:[[0,0,7,7,1],[9,0,7,7,1],[18,0,7,7,1],[27,0,7,7,1],[0,11,36,7],[0,20,36,7]], heads:[[0,0,14,3,1],[0,5,36,7],[0,16,14,3,1],[0,21,36,7]], both:[[0,0,7,6,1],[9,0,7,6,1],[18,0,7,6,1],[27,0,7,6,1],[0,7,7,2],[9,7,7,2],[18,7,7,2],[27,7,7,2],[0,13,36,6],[0,21,36,6]], own:[[0,0,17,12],[19,0,17,12],[0,15,17,12,1],[19,15,17,12]], colour:[[0,0,17,12],[19,0,17,12],[0,15,17,12],[19,15,17,12]], soft:[[0,0,17,12,1],[19,0,17,12,1],[0,15,17,12,1],[19,15,17,12,1]], row:[[0,2,13,7,1],[15,2,13,7,1],[30,2,6,7,1],[0,13,36,6],[0,21,36,6]], shelves:[[0,0,36,7,1],[0,9,36,7,1],[0,18,36,7,1]] };
const regSeg = (attr, L, now) => `<div class="seg segfull seg4${L.length===5 ? " seg5" : ""} seglook">${L.map(([id, l])=>`<button ${attr}="${id}" class="${now===id?"on":""}" aria-label="${t(l)}"><svg class="regpic" width="36" height="28" viewBox="0 0 36 28" aria-hidden="true">${REG_PIC[id].map(r=>`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="2"${r[4]?' class="h"':""}/>`).join("")}</svg><span>${t(l)}</span></button>`).join("")}</div>`;
const QUICK_LOOKS = [
  { id:"list",    label:"List",        short:"List",     cols:1 },
  { id:"simple",  label:"Simple",      short:"Simple",   cols:2 },
  { id:"comfy",   label:"Comfortable", short:"Comfy",    cols:3 },
  { id:"compact", label:"Compact",     short:"Compact",  cols:4 },
  { id:"variable", label:"Variable",   short:"Variable", cols:0 } ];
/* v3.34 (the household): a small picture of each quick look — the tiles in the accent colour, and with Group by category on, a grey
   heading above each group, so the five pictures change with the switch. currentColor-free: the colours are CSS variables
   (--lkt tiles, --lkh headings) set in app.css, so dark and the other themes follow. */
function lookPic(id, grouped){ const W=44, R=(x,y,w,h,f,rx)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx||2}" fill="var(${f})"/>`;
  const n={ list:1, simple:2, comfy:3, compact:4 }[id];
  const grid=(y,rows)=>{ const gap=2.5, w=(W-(n-1)*gap)/n, h=n===1?4.6:(n===2?w*.58:w*.78); let s="";
    for(let r=0;r<rows;r++) for(let c=0;c<n;c++) s+=R(c*(w+gap), y+r*(h+gap), w, h, "--lkt", n===1?1.4:2);
    return [s, y+rows*(h+gap)]; };
  const vari=(y,ws)=>{ let s="", x=0, yy=y; for(const w of ws){ if(x+w>W+0.1){ x=0; yy+=7.2; } s+=R(x,yy,w,5.6,"--lkt",1.8); x+=w+2.5; } return [s, yy+7.2]; };
  let s="";
  if(grouped){ const part=(y,big)=> id==="variable" ? vari(y, big?[20,14,12,22]:[16,26]) : grid(y, id==="list"?2:1);
    s+=R(0,0,18,3,"--lkh",1.5); let [a,b]=part(5,true); s+=a; s+=R(0,b+1.5,18,3,"--lkh",1.5); let [c]=part(b+6.5,false); s+=c; }
  else { s = id==="variable" ? vari(0,[20,14,12,22,16,26,18,14])[0] : grid(0, n===1?5:(n===2?3:2))[0]; }
  return `<svg class="lookpic" viewBox="0 0 44 40" width="44" height="40" aria-hidden="true">${s}</svg>`; }
function quickLookNow(){ const c=largeCols();   // which one the settings match now, or ""
  const q=QUICK_LOOKS.find(q=>q.cols===c);
  return (q && dispBase()==="large") ? q.id : ""; }
function applyQuickLook(id){ const q=QUICK_LOOKS.find(x=>x.id===id); if(!q || quickLookNow()===id) return;
  const was={ cols:localStorage.getItem("ml_largecols"), disp:JSON.stringify(displays) };
  const put=(k,v)=>{ try{ if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} };
  const set=(cols,disp)=>{ put("ml_largecols",cols);
    displays=disp; put("ml_displays", JSON.stringify(displays)); };
  const d=Object.assign({}, displays); d[optMode()]="large";
  set(String(q.cols), d);
  lookToast(q, ()=>set(was.cols, JSON.parse(was.disp))); }
function lookToast(q, undo){ toast=tf("Look: {x}", { x:t(q.label) }); toastAction={ label:"Undo", fn:()=>{ undo(); toast=null; toastAction=null; clearTimeout(_toastT); render(); } };
  render(); clearTimeout(_toastT); _toastT=setTimeout(()=>{ toast=null; toastAction=null; softRender(); }, 5000); }
function recipeLookNow(){ return QUICK_LOOKS.find(q=>q.cols===recipeOwnCols()).id; }
function applyRecipeLook(id){ const q=QUICK_LOOKS.find(x=>x.id===id); if(!q || recipeLookNow()===id) return; const was=recipeOwnCols();
  const set=c=>{ try{ if(c===2) localStorage.removeItem("ml_rcpcols"); else localStorage.setItem("ml_rcpcols", String(c)); }catch(e){} };
  set(q.cols); lookToast(q, ()=>set(was)); }
// Smart add (AI ✨) on/off — global; ON keeps the ✨ button by the add box, OFF hides it.
let _smart = localStorage.getItem("ml_smart");
function smartOn(){ return _smart===null ? true : _smart==="1"; }
function setSmart(on){ _smart = on?"1":"0"; localStorage.setItem("ml_smart", _smart); render(); }
let optOpen=false, listsOpen=false, fabMoveOpen=false, settingsFrom=1;   // settingsFrom: page the Settings tab was opened from (for the ‹ back slide); 1 = Shop as of v1.87's renumber
// v1.10 bottom-first add sheet
let addOpen=false, addTab="reg", _addScrollY=0;
/* v1.44 item 5: focusing the search bar makes iOS scroll the page underneath to reveal the input, so
   the shop list is somewhere else when the sheet closes. position:fixed on <body> freezes it; the
   saved offset is restored on close. The fixed chrome still resolves against the viewport (body is
   not transformed), so nothing else moves. */
let _lockY=0, _locked=false;
/* v1.48: the offset has to be CAPTURED before the sheet's own render runs and APPLIED after it.
   pinAddSheet() calls window.scrollTo(0,0) to undo iOS's visual-viewport scroll, and since v1.47
   moved the lock to after the render, the lock was reading a scroll position that had already been
   zeroed — so closing the sheet dumped you at the top of the list instead of where you were. */
function lockPageScroll(y){ if(_locked) return; _locked=true;
  _lockY = (typeof y==="number") ? y : (window.scrollY||window.pageYOffset||0);
  const b=document.body.style; b.position="fixed"; b.top=(-_lockY)+"px"; b.left="0"; b.right="0"; b.width="100%"; }
/* v1.48: clearing the styles and RESTORING the scroll are two separate steps. Scrolling here would
   land while the document is still the collapsed one the fixed <body> left behind — the browser
   clamps to whatever fits, which is why the page came back at the top. Return the offset and let the
   caller apply it after its render has put the full-height page back. */
function unlockPageScroll(){ if(!_locked) return 0; _locked=false;
  const b=document.body.style; b.position=""; b.top=""; b.left=""; b.right=""; b.width="";
  return _lockY; }
/* v2.29: a page lock or a keyboard offset that outlived its sheet left the floating "+" halfway up the screen and the page
   unable to scroll until another page was opened (the household's screenshot). Undo both whenever nothing should hold
   them: no add sheet open or closing, no field with the keyboard up. Runs on a touch and after every render. */
function healStuck(){ let moved = false;
  if(_locked && !addOpen && !_addClosing){ const y = unlockPageScroll(); window.scrollTo(0, y); moved = true; }
  const ae = document.activeElement, typing = !!(ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA"));
  if(kbOffset > 0 && !typing && !addOpen){ kbActive = false; kbOffset = 0; applyKb(); moved = true; }
  if(moved){ uiTrail("heal"); syncZoomHeight(); } fabCheck("check"); if(_short || shortBy()) barCheck("touch"); }
if(typeof document !== "undefined") document.addEventListener("touchstart", () => { try{ healStuck(); }catch(e){} }, { passive:true, capture:true });
/* v2.32 (the household's item 12): the "+" still sat halfway up the page now and then. Its height above the bottom bar is
   set when the page is measured (syncZoomHeight); measured while the keyboard or a sheet had moved things, and not measured
   again after, it stays up there until another page is opened — which is what fixed it. So: the page is measured again
   when the keyboard closes and when the visible area changes size, a check puts the "+" back if it is out of place, and
   each time that happens it is written down with what led up to it (v3.74: the cause is gone, see syncZoomHeight; the checks
   and the log stay until the phone has shown it) (ml_stucklog, on this phone: Settings › Help › Screen
   log, and Send feedback can send it). */
var _uiTrail = [];   // the last few things that happened to the screen. var: boot-order rule
function uiTrail(e){ try{ _uiTrail.push((Math.round(performance.now()/100)/10) + "s " + e); if(_uiTrail.length > 12) _uiTrail.shift(); }catch(x){} }
function stuckLog(){ try{ const a=JSON.parse(localStorage.getItem("ml_stucklog")||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function fabCheck(src){ const fw=document.getElementById("shopAddFabWrap"), bb=document.getElementById("bottomnav");
  if(!fw || !bb || addOpen || fw.style.display==="none") return;
  const ae=document.activeElement; if(ae && (ae.tagName==="INPUT" || ae.tagName==="TEXTAREA")) return;   // the keyboard may be up
  const f=fw.getBoundingClientRect(), b=bb.getBoundingClientRect();
  if(!f.height || !b.height || b.top >= window.innerHeight) return;
  const gap=Math.round(b.top - f.bottom), vv=window.visualViewport;
  if(gap <= 40 || (vv && vv.height <= 0)) return;   // where it belongs: about 12px above the bar; v3.74: and a view with no height (0, -47) is the app being put away, nobody is looking
  const entry={ t:Date.now(), v:APP_VERSION, src, gap, fab:Math.round(f.bottom), bar:Math.round(b.top), ih:window.innerHeight,
    vvh:vv?Math.round(vv.height):0, vvt:vv?Math.round(vv.offsetTop):0, sy:Math.round(window.scrollY), kb:Math.round(kbOffset||0),
    lock:!!_locked, page:["plan","shop","settings"][curPageIdx()]||"", trail:_uiTrail.slice(-8) };
  try{ const a=stuckLog(); a.unshift(entry); localStorage.setItem("ml_stucklog", JSON.stringify(a.slice(0,10))); }catch(e){}
  uiTrail("fab put back ("+gap+"px)"); syncZoomHeight(); }
/* v3.83 (the household: the bottom bar "is moving to middle of screen while scrolling"; their screenshot: the bar AND the wallpaper end
   where the keyboard was). The page asked the phone to shrink the screen for the keyboard (interactive-widget=resizes-content). An iPhone
   ignored that until Safari 27.3; now it does as asked, and it can stay shrunk once the keyboard has gone. The window itself is short then,
   so barCheck, which measures from the window's foot, saw nothing wrong. So: index.html no longer asks (Android still does, below), and if
   the window is still short with no keyboard, it is measured again; if that does not help, --short tells the stylesheet how far down the
   real foot is, and everything pinned to the foot goes there until the window is whole. Only an iPhone held upright, and only when the
   missing part is the size of a keyboard (Safari's own bars come and go, and are smaller). */
var _tall = { w:0, h:0 }, _short = 0, _shortT = 0;   // var: boot-order rule
const ON_IPHONE = typeof navigator !== "undefined" && /iPhone|iPod/.test(navigator.userAgent||"");
if(typeof navigator !== "undefined" && /Android/.test(navigator.userAgent||"")) try{ document.querySelector('meta[name="viewport"]').content += ", interactive-widget=resizes-content"; }catch(e){}
function fieldFocused(){ const ae=document.activeElement; return !!(ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable)); }
function shortBy(){ const w=window.innerWidth, h=window.innerHeight; if(!ON_IPHONE || w > 500 || h <= 0) return 0;   // on its side: nothing to compare with
  if(_tall.w!==w) _tall={ w, h }; if(h > _tall.h) _tall.h=h;
  const by=_tall.h - h; return by >= 160 ? by : 0; }
function setShort(px){ if(px===_short) return; _short=px; const s=document.documentElement.style; if(px) s.setProperty("--short", px+"px"); else s.removeProperty("--short"); }
function screenShort(src){ const by=shortBy(); if(!by || fieldFocused()){ setShort(0); return false; }
  if(_short){ setShort(by); return true; }
  if(_shortT) return true;   // already being put right (its own scroll comes back here)
  const y=window.scrollY;
  try{ window.scrollTo(window.scrollX, y+1); window.scrollTo(window.scrollX, y);
    const m=document.querySelector('meta[name="viewport"]'), c=m.content; m.content=c+", minimum-scale=1"; void document.body.offsetHeight; m.content=c; }catch(e){}
  _shortT=setTimeout(()=>{ _shortT=0; const b=shortBy(), typing=fieldFocused(); setShort(typing ? 0 : b);
    try{ const a=stuckLog(), vv=window.visualViewport; a.unshift({ t:Date.now(), v:APP_VERSION, src:"short "+src, gap:by, ih:window.innerHeight, vvh:vv?Math.round(vv.height):0, vvt:vv?Math.round(vv.offsetTop):0,
      sy:Math.round(y), healed:!b, page:["plan","shop","settings"][curPageIdx()]||"", trail:_uiTrail.slice(-8) }); localStorage.setItem("ml_stucklog", JSON.stringify(a.slice(0,10))); }catch(e){}
    uiTrail("screen short "+by+(b ? ", moved down" : ", put right")); }, 250);
  return true; }
/* v2.59 (the household's screen log): after the keyboard closes, an iPhone can leave the bars that are pinned to the screen
   where the keyboard pushed them — fabCheck put the "+" back, but the bottom bar stayed up, and on a page with no "+"
   (Settings) nothing was checked at all. A one-pixel scroll and back makes iOS place pinned bars again; it never jumps the
   page. Logged like the "+" so the Screen log shows it. */
function barCheck(src){ const bb=document.getElementById("bottomnav"); if(!bb) return;
  if(screenShort(src)) return;
  const ae=document.activeElement; if(ae && (ae.tagName==="INPUT" || ae.tagName==="TEXTAREA")) return;   // the keyboard may be up
  const vv=window.visualViewport, b=bb.getBoundingClientRect(); if(!b.height) return;
  const off = vv ? Math.round(vv.offsetTop) : 0, high = Math.round(window.innerHeight - b.bottom);
  if((off <= 0 && high <= 120) || (vv && vv.height <= 0)) return;   // where it belongs: about 44px above the foot of the screen
  const y = window.scrollY; try{ window.scrollTo(window.scrollX, y + 1); window.scrollTo(window.scrollX, y); }catch(e){}
  try{ const a=stuckLog(); a.unshift({ t:Date.now(), v:APP_VERSION, src:"bar "+src, gap:high, bar:Math.round(b.top), ih:window.innerHeight,
    vvh:vv?Math.round(vv.height):0, vvt:off, sy:Math.round(y), page:["plan","shop","settings"][curPageIdx()]||"", trail:_uiTrail.slice(-8) });
    localStorage.setItem("ml_stucklog", JSON.stringify(a.slice(0,10))); }catch(e){}
  uiTrail("bar put back ("+high+"px)"); }
if(typeof document !== "undefined"){
  document.addEventListener("focusin", e=>{ const t=e.target; uiTrail("focus "+((t&&t.tagName)||"")+((t&&t.id)?"#"+t.id:"")); });
  document.addEventListener("focusout", e=>{ const t=e.target; uiTrail("blur "+((t&&t.tagName)||"")+((t&&t.id)?"#"+t.id:""));
    setTimeout(()=>{ try{ syncZoomHeight(); fabCheck("blur"); barCheck("blur"); }catch(x){} }, 400); });   // the keyboard has closed: measure again
  if(ON_IPHONE){ let _scT=0; const look=src=>{ clearTimeout(_scT); _scT=setTimeout(()=>{ try{ if(_short || shortBy()) barCheck(src); }catch(x){} }, 200); };
    shortBy(); window.addEventListener("scroll", ()=>look("scroll"), { passive:true, capture:true }); window.addEventListener("resize", ()=>look("window")); window.addEventListener("pageshow", ()=>look("back")); }
  if(window.visualViewport){ let _vvT=0; window.visualViewport.addEventListener("resize", ()=>{ clearTimeout(_vvT);
    _vvT=setTimeout(()=>{ try{ uiTrail("view "+Math.round(window.visualViewport.height)); fabCheck("resize"); barCheck("resize"); }catch(x){} }, 300); }); } }
/* v1.44 item 5: everything added while the sheet is open is provisional. The return key keeps it;
   Cancel (button, scrim tap, swipe-down) takes it all back off the list. Only ids CREATED during this
   session are tracked, so an item that was already on the list before you opened the sheet is never
   removed by a cancel.
   Tradeoff: addEntries/addFromRegular call save(), so a staged item does sync to the household
   briefly and a cancel syncs the removal. Deferring save() would be a state-schema change. */
let addStaged=[];
var addFromCat = null;   // v2.37 the category of the Regulars "+" tile the add sheet was opened from. var: read at boot
function stageAdds(fn){
  const before=new Set(state.items.map(i=>i.id));
  fn();
  state.items.forEach(i=>{ if(!before.has(i.id) && !addStaged.includes(i.id)) addStaged.push(i.id); });
}
// v1.32 inline edit-item panel shown above the search bar after picking an item.
// addEditPrefix (v1.35) is the fixed text before this pick's contribution, so the search
// bar can be re-synced to "Name qty× weight, " on every live edit without re-parsing.
let addEditId=null, addEditPrefix="", addLastQuery="";
var _aeOrig=null;   // v2.65: {id,name,cat} of the item the add-sheet panel opened on
let wOpen=null;   // item id whose weight choices are expanded
/* v1.68: a native colour overlay is anchored to its <input>, so ANY re-render dismisses it — not just
   the picker's own. While one is open, a render from somewhere else (a Firestore echo, a toast
   expiring) is skipped. Both the picker's `change` and its `blur` clear the flag and render once, so
   this cannot get stuck: whichever fires first ends the deferral. */
let _colorPicking=false;
/* v1.68: belt and braces. `change` and `blur` both clear the flag, but if a platform ever fired
   neither, renders would stay deferred for good and the whole app would look frozen. Any tap anywhere
   means the overlay is no longer up, so it releases the deferral and repaints once. Capture phase, so
   it runs before the tapped control's own handler decides whether to render. */
document.addEventListener("pointerdown", (e)=>{
  /* a tap inside the sample is the Done button's business — everything else means the overlay is gone */
  if(_colorPicking && !(e.target && e.target.closest && e.target.closest("#colorpeek"))) endColorPick();
}, true);
/* v1.69: a live sample of the real thing, pinned to the top of the screen while a colour picker is
   open. The platform's colour overlay covers the bottom of the display and the Settings page itself
   only shows swatches, so there was nothing on screen that answered "what does this colour DO".
   Every colour in it comes from a CSS custom property, never an inline style: v1.68 deliberately
   skips the re-render while you drag, so a sample built from markup would sit frozen while the rest
   of the page repainted. Tokens repaint on their own — the sample follows for free.
   It is mounted outside #app because a render rebuilds app.innerHTML and would throw it away. */
let _peekEl=null;
function colorPeek(on){
  if(on && !_peekEl){
    _peekEl=document.createElement("div");
    _peekEl.id="colorpeek"; _peekEl.setAttribute("aria-hidden","true");
    _peekEl.innerHTML =
      `<div class="cpk-cat"><span class="cpk-dot"></span><span class="cpk-name">Meat</span><span class="cpk-num">1/3</span>`
      + `<button type="button" class="cpk-done" id="cpkDone">Done</button></div>`
      + `<div class="cpk-row">`
      + `<span class="cpk-tile cpk-sel">🥩 Steak <i class="cpk-meta">2× 500g</i></span>`
      + `<span class="cpk-tile cpk-uns">🧀 Cheese <i class="cpk-meta">1×</i></span>`
      + `</div>`;
    document.body.appendChild(_peekEl);
    /* v1.70: wired once, here, because the sample lives outside #app and wireOptions never sees it. */
    const dn=_peekEl.querySelector("#cpkDone");
    if(dn) dn.onclick=()=>endColorPick();
  }
  document.body.classList.toggle("peek", !!on);
}
/* v1.70: the one way a pick ends — whether the overlay was dismissed, tapped away from, or finished
   with Done. Applying a colour never comes through here; only leaving the picker does. Guarded so the
   several routes that can all fire for one dismissal rebuild the page once, not three times. */
function endColorPick(){
  if(!_colorPicking) return;
  _colorPicking=false; colorPeek(false); render();
}
// v1.11 done-shopping dialog
let finishOpen=false;
// A18 ✨ Smart add (planning-mode AI parse → preview → confirm)
let smartOpen=false, smartLoading=false, smartError="", smartItems=[], smartEdit=null;
var smartWOpen=null, smartCOpen=null;   // v2.67: the review editor's open Measure / Category row (an index)
// B3 recipe → list (text-first): pours extracted ingredients into the shared Smart-add preview
let smartServings=null;
let smartTitle="";
let view="detail", listActOpen=false, listActCode=null, newListOpen=false, newListDraft="", diagOpen=false, diagPredExpand=new Set(), diagPredSort="az";
// v1.21 restore the last page the user was on across app restarts (item 5). optOpen is declared above; view/optOpen are ignored until onboarding completes.
/* v1.87: page indexes moved a second time when the Lists page went, so the key is versioned again —
   a stored 0 used to mean Lists and now means Plan, which is exactly the kind of silent wrong-page
   landing this avoids. An absent key lands on the shop, which is where a first launch belongs. */
(()=>{ try{ const lv=localStorage.getItem("ml_lastview3");
  if(lv==="0") view="plan"; else if(lv==="2") optOpen=true; else view="detail"; }catch(e){} })();
/* v4.11 (from the mock-up): the first tab is the page the app opens on. Within the hour, or with a cart begun in the last three, it is where it was left */
var _bootTab="";
function bootTab(){ let at=0, tab=""; try{ const v=String(localStorage.getItem("ml_lastviewt")||"").split("|"); at=+v[0]||0; tab=v[1]||""; }catch(e){} if(!at) return; const now=Date.now(), cart=(state.items||[]).some(i=>i.checked && now-(i.checkedAt||0)<3*3600000);
  if(now-at<3600000 || cart){ _bootTab=tab; return; } const k=tabOrder()[0]; optOpen=false; _bootTab=k; view=k==="shop" ? "detail" : "plan"; }
function listStats(code){ try{ const s=(code===listCode)?state:JSON.parse(localStorage.getItem("ml_cache_"+code)||"null"); const items=(s&&s.items)||[]; const total=items.length, done=items.filter(i=>i.checked).length; return {total, done, pct: total?Math.round(done/total*100):0}; }catch(e){ return {total:0,done:0,pct:0}; } }
function renameListCode(code){ const a=getLists(); const l=a.find(x=>x.code===code); const name=prompt(t("Rename this list:"), (l&&l.name)||"Groceries"); if(name===null) return;
  const nm=(name||"").trim()||"Groceries"; rememberList(code, nm);
  if(code===listCode){ state.name=nm; save(); } listActOpen=false; render(); }
function duplicateListCode(code){
  let src; try{ src = (code===listCode) ? state : JSON.parse(localStorage.getItem("ml_cache_"+code)||"null"); }catch(e){ src=null; }
  listActOpen=false;
  if(!src || !src.items){ showToast("Open this list once before duplicating"); render(); return; }
  const base=(getLists().find(x=>x.code===code)||{}).name || src.name || "List";
  const newCode=newListCode(), newName=base+" copy";
  const dup={
    items:(src.items||[]).map(i=>({...i, id:uid(), checked:false, checkedBy:null})),
    buyAgain:(src.buyAgain||[]).map(b=>({...b})),
    stores:(src.stores||[]).map(s=>({...s})),
    storeMeta:src.storeMeta?{...src.storeMeta}:{},
    members:(me?[me]:[]),
    categories:src.categories?JSON.parse(JSON.stringify(src.categories)):null,
    name:newName,
    baMeta:src.baMeta?{...src.baMeta}:{label:"Buy again",emoji:"↩",img:"",pos:99}
  };
  rememberList(newCode, newName);
  switchList(newCode);
  state=homeFit(dup); resetItemSigs(); ensureCats(); save(); render();
  showToast(tf("Duplicated as “{x}”", { x:newName }));
}
function delListUndo(code){ const a=getLists(); const i=a.findIndex(x=>x.code===code); if(i<0){ listActOpen=false; render(); return; }
  const removed=a[i], home=homeLeaving(code); a.splice(i,1); saveLists(a); listActOpen=false;
  goneMark(code); acctWrite({ gone:{ [code]:Date.now() } });   // v2.56 item 6: stays removed
  /* v2.32 (item 4): removing the list that was open left its name at the top with nothing behind it. The first list left
     opens instead (Undo brings the removed one back and opens it again); with none left, the app starts afresh. */
  const wasOpen = code===listCode;
  if(wasOpen){ if(a.length) switchList(a[0].code); else { localStorage.removeItem(LS_LASTLIST); location.href=location.pathname; return; } }
  const homeBack=home();
  toast="“"+(removed.name||"List")+"” removed"; toastAction={ label:"Undo", fn:()=>{ const b=getLists(); b.splice(Math.min(i,b.length),0,removed); saveLists(b); homeBack();
    goneClear(code); acctWrite({ lists:{ [code]:{ name:removed.name||"Groceries", ts:Date.now() } } });   // v2.56 item 6: a later ts re-adds it
    toast=null; toastAction=null; clearTimeout(_toastT); if(wasOpen) switchList(removed.code); else { homeFit(state); homeListen(); render(); } } };
  render(); clearTimeout(_toastT); _toastT=setTimeout(()=>{ toast=null; toastAction=null; render(); }, 5000); }
/* v1.51 — per-list history. Deliberately NOT part of `state`: the synced document's schema is fixed,
   and an append-only log shared between phones would need its own merge rules in save()/subscribe()
   (two shoppers adding at once must not clobber each other's entries). Keeping it in localStorage
   means it is honest about what it is — what happened to this list on this device — and it cannot
   affect sync. Newest first, capped so a long-running list cannot fill the quota. */
const HIST_CAP = 400;
const HIST_LABEL = { add:"added", rm:"removed", buy:"bought", regadd:"saved to Regulars",
                     regrm:"removed from Regulars", del:"deleted" };
function histKey(code){ return "ml_hist_" + code; }
function histRead(code){ try{ const a=JSON.parse(localStorage.getItem(histKey(code))||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function histLog(action, name, code){
  if(!name) return;
  const c = code || listCode;
  try{
    const a = histRead(c);
    a.unshift({ t:Date.now(), a:action, n:String(name).slice(0,60), by:(typeof me!=="undefined"&&me)?me:"" });
    localStorage.setItem(histKey(c), JSON.stringify(a.slice(0,HIST_CAP)));
  }catch(e){}
}
function histClear(code){ try{ localStorage.removeItem(histKey(code)); }catch(e){} }
function getLists(){ try{ return JSON.parse(localStorage.getItem("ml_lists")||"[]"); }catch(e){ return []; } }
function saveLists(a){ localStorage.setItem("ml_lists", JSON.stringify(a)); }
/* v2.13: the Sandbox was created as "🧪 Sandbox" until now; the household asked for the test tube to go.
   Renames a list still carrying that exact name, wherever the list is loaded from (cache or sync). */
function dropTube(){ if(!/^🧪\s*Sandbox$/u.test(String(state && state.name || ""))) return false;
  state.name="Sandbox"; try{ rememberList(listCode, "Sandbox"); }catch(e){} return true; }
/* v2.56 item 6: a list removed on this phone stays removed — the home-screen address (?list=) and the account sync
   would otherwise bring it back. ml_gonelists: code → when it was removed (ms). Opening or joining it on purpose clears it. */
function goneGet(){ try{ const o=JSON.parse(localStorage.getItem("ml_gonelists")||"{}"); return (o && typeof o==="object" && !Array.isArray(o)) ? o : {}; }catch(e){ return {}; } }
function goneMark(code){ const o=goneGet(); o[code]=Date.now(); try{ localStorage.setItem("ml_gonelists", JSON.stringify(o)); }catch(e){} }
function goneClear(code){ const o=goneGet(); if(!(code in o)) return; delete o[code]; try{ localStorage.setItem("ml_gonelists", JSON.stringify(o)); }catch(e){} }
function rememberList(code,name){ goneClear(code); const a=getLists(); const i=a.findIndex(x=>x.code===code);
  if(i>=0){ if(name && a[i].name!==name){ a[i].name=name; saveLists(a); if(!_acctQuiet) acctWrite({ lists:{ [code]:{ name, ts:Date.now() } } }); } }   // v2.40: the account keeps the name
  else { a.push({code, name:name||"Groceries"}); saveLists(a); if(!_acctQuiet) acctWrite({ lists:{ [code]:{ name:name||"Groceries", ts:Date.now() } } }); } }   // v2.40: and the new list
function newListPrompt(){ listsOpen=false; newListOpen=true; newListDraft=""; render(); }
function newListSheet(){ return `<div class="sheet-bg kbpin" id="newListBg"><div class="sheet" id="newListSheet">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${t("New list")}</div>
    <div style="display:flex;gap:8px;align-items:stretch">
      <input id="newListName" placeholder="${t("List name")}" value="${esc(newListDraft)}" autocomplete="off" style="flex:1;min-width:0;height:48px;padding:0 14px;border-radius:14px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text);font-size:16px" />
      <button id="newListCreate" style="flex:none;padding:0 18px;border-radius:14px;border:none;background:var(--btn);color:#fff;font-weight:800;font-size:15px">${t("Create")}</button>
    </div></div></div>`; }
function createNewListFromSheet(){ const nm=(newListDraft||"").trim()||"Untitled list"; const code=newListCode();
  rememberList(code, nm); newListOpen=false; newListDraft=""; _freshList=code; switchList(code); view="detail"; shopMode=false; save(); render(); }
// Re-load the per-list learning stores after listCode changes, so the AI shop order and
// restock cadence (and the diagnostics that show them) reflect the now-active list.
function reloadLearn(){
  aiOrder=loadLearn("ml_aiorder"); aiItems=loadLearn("ml_aiitems"); aiItemsApplied=loadLearn("ml_aiitemsapplied");
  aiApplied=loadLearn("ml_aiapplied"); aiDismiss=loadLearn("ml_aidismiss");
  purch=loadLearn("ml_purch"); predictSeen=loadLearn("ml_predict_seen");
  _aiTripCats=[]; _aiTripItems=[];
}
/* v1.91: the page you were on survives the switch. `view="detail"` below was unconditional, so
   picking another list from the switcher on the Plan page dropped you onto Shop — the switcher is
   reachable from both pages since v1.87, so it has to leave you where it found you. Captured before
   the early return, so the "same list" path is covered too. */
function switchList(code){ const wasPlan = (view==="plan"); listsOpen=false; if(code===listCode){ render(); return; }
  listCode=code; localStorage.setItem(LS_LASTLIST, code);
  LS = { me:"ml_me", collapse:"ml_collapse_"+code, cache:"ml_cache_"+code };
  reloadLearn();
  try{ collapse = JSON.parse(localStorage.getItem(LS.collapse) || '{"cats":[],"ba":false}'); }catch(e){ collapse={cats:[],ba:false}; }
  collapse.checked = false;   // v2.10: the cart always opens folded; a tap unfolds it for the session
  state = { items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:[], categories:null, name:(getLists().find(l=>l.code===code)||{}).name||"", baMeta:{label:"Buy again",emoji:"↩",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[]}, prices:{}, aisle:{}, memb:{}, shopping:{}, templates:[], spend:[], looks:{}, aislemap:{}, itemTomb:{}, parts:[], clr:{}, feedPins:{}, feedAt:0, mv:0 };
  try{ const c=JSON.parse(localStorage.getItem(LS.cache) || "null"); if(c){ state=c; dropTube(); aiAdopt(); } }catch(e){} homeFit(state);
  resetItemSigs();
  if(!state.purch || typeof state.purch!=="object") state.purch={};
  state.purch = purchMerge(state.purch, purch);   // fold any legacy per-device history into the shared copy
  purch = state.purch;
  ensureCats(); editing=null; quickEdit=null; view = wasPlan ? "plan" : "detail"; shopMode=false;
  addrSet(); accessInfo = null; accessDenied = ""; _accessFor = "";   // who is on the list just left is not who is on this one
  subscribe(); accessCheck(); render(); }
function renameList(){ const name=prompt(t("Rename this list:"), state.name||"Groceries"); if(name===null) return;
  state.name=(name||"").trim()||"Groceries"; rememberList(listCode, state.name); save(); render(); }
function moveList(code,dir){ const a=getLists(); const i=a.findIndex(x=>x.code===code); const j=i+dir;
  if(i<0||j<0||j>=a.length) return; const t=a[i]; a[i]=a[j]; a[j]=t; saveLists(a); render(); }
function delList(code){ const a=getLists(); const l=a.find(x=>x.code===code);
  if(!confirm(tf("Remove “{x}” from your lists?\n\nThe list itself isn't deleted — you can re-add it later with its share link.", { x:(l&&l.name)||t("this list") }))) return;
  const b=a.filter(x=>x.code!==code), home=homeLeaving(code); saveLists(b);
  goneMark(code); acctWrite({ gone:{ [code]:Date.now() } });   // v2.56 item 6: stays removed
  if(code===listCode){ if(b.length){ switchList(b[0].code); home(); render(); } else { localStorage.removeItem(LS_LASTLIST); location.href=location.pathname; } }
  else { home(); render(); } }
let soundOn = localStorage.getItem("ml_sound")==="1";
let __ac=null;
function playTick(up){ if(!soundOn) return;
  try { __ac = __ac || new (window.AudioContext||window.webkitAudioContext)(); if(__ac.state==="suspended") __ac.resume();
    const o=__ac.createOscillator(), g=__ac.createGain(); o.type="triangle"; o.frequency.value = up===false ? 392 : 880;
    g.gain.setValueAtTime(0.0001,__ac.currentTime); g.gain.exponentialRampToValueAtTime(0.18,__ac.currentTime+0.005);
    g.gain.exponentialRampToValueAtTime(0.0001,__ac.currentTime+0.12);
    o.connect(g); g.connect(__ac.destination); o.start(); o.stop(__ac.currentTime+0.13);
  } catch(e){} }
function toggleSound(){ soundOn=!soundOn; localStorage.setItem("ml_sound", soundOn?"1":"0"); render(); }
let lastPop=null;

let state = { items:[], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:[], categories:null, name:"", baMeta:{label:"Buy again",emoji:"↩",img:"",pos:99}, predictReset:0, purch:{}, plan:{days:{},recipes:[]}, prices:{}, aisle:{}, memb:{}, shopping:{}, templates:[], spend:[], looks:{}, aislemap:{}, itemTomb:{}, parts:[], clr:{}, feedPins:{}, feedAt:0, mv:0 };
if(!_hold) rememberList(listCode);
try { const c = JSON.parse(localStorage.getItem(LS.cache) || "null"); if(c){ state = c; dropTube(); aiAdopt(); } } catch(e){}
homeFit(state);   // v4.11: the week and the recipes are the home list's, whichever list is open
resetItemSigs();
if(!state.purch || typeof state.purch!=="object") state.purch={};
state.purch = purchMerge(state.purch, purch);   // fold any legacy per-device history into the shared copy
purch = state.purch;
if(shopMode && !(state.items||[]).length){ shopMode=false; }   // nothing to shop — open on Plan
bootTab();
let toast=null, toastAction=null, _toastT=null, catEntry=null, editing=null, configured=false;
let editCatOpen=false, editSubOpen=false;   // v1.26 collapsible Category / Subcategory sections in the edit sheet
var editMoreOpen = false;   // v3.10 (U5): Edit item's "More" (photo, where to buy, flags) — open for this item only
var editNoteOpen=false, _editFoldKey="", _aeFoldKey="";   // v2.57 item 9: the Note section; which edit was last shown folded. var: boot-order rule
/* v2.57 item 9a: an edit always opens folded — when the edit shown is not the one shown last, every section closes */
function editFold(key){ if(key!==_editFoldKey){ _editFoldKey=key; editCatOpen=editSubOpen=editWhereOpen=editNoteOpen=false; editMoreOpen=false; } }
var aeMoreOpen = false;   // v3.36: the + sheet panel's arrow (the photo) — open for this item only
function aeFold(key){ if(key!==_aeFoldKey){ _aeFoldKey=key; editCatOpen=editSubOpen=editWhereOpen=editNoteOpen=false; aeMoreOpen=false; } }
/* v2.57 item 9d: note suggestions — notes used before for this name (items and Regulars), then NOTE_HINTS for its stem */
function noteParts(n){ return String(n||"").split(/\s*,\s*/).map(x=>x.trim()).filter(Boolean); }
function noteSuggest(name){ const nm=String(name||"").trim().toLowerCase(); if(!nm) return [];
  const seen=new Set(), out=[];
  const add=x=>{ const k=x.toLowerCase(); if(!seen.has(k)){ seen.add(k); out.push(x); } };
  const used=[]; [...(state.items||[]), ...(state.buyAgain||[])].forEach(i=>{ if(i && String(i.name||"").trim().toLowerCase()===nm) noteParts(i.note).forEach(x=>used.push(x)); });
  used.forEach(add);   // v2.68: every part learned from this name's Regulars and items, first
  const stem=Object.keys(NOTE_HINTS).sort((a,b)=>b.length-a.length).find(k=>new RegExp("(^|[^a-z])"+k+"(e?s)?($|[^a-z])").test(nm));
  if(stem) NOTE_HINTS[stem].forEach(add);
  /* v2.89: this phone's own order and hidden suggestions for the name (noteSgGet) */
  const rec=noteSgGet(nm), hid=new Set(rec.h), ord=rec.o;
  const kept=out.filter(x=>!hid.has(x.toLowerCase()));
  const rank=x=>{ const i=ord.indexOf(x.toLowerCase()); return i<0 ? Infinity : i; };
  const sorted=kept.map((x,i)=>[x,i]).sort((a,b)=>(rank(a[0])-rank(b[0])) || (a[1]-b[1])).map(p=>p[0]);
  return sorted.slice(0,12); }
/* v2.89 (the household): the suggested notes' order and the ones removed, per name — kept on THIS phone (localStorage
   ml_notesg = { "<name lowercased>": { o:[order], h:[hidden] } }, a preference, so in both APP_EXCLUDE regexes). Not shared:
   a household-wide version would need a new list field and the owner publishing new Firestore rules. */
function noteSgAll(){ try{ const o=JSON.parse(localStorage.getItem("ml_notesg")||"{}"); return (o && typeof o==="object" && !Array.isArray(o)) ? o : {}; }catch(e){ return {}; } }
function noteSgGet(name){ const nm=String(name||"").trim().toLowerCase(); const r=noteSgAll()[nm]||{};
  const arr=a=>Array.isArray(a) ? a.map(x=>String(x).toLowerCase()) : [];
  return { o:arr(r.o), h:arr(r.h) }; }
function noteSgSet(name, rec){ const nm=String(name||"").trim().toLowerCase(); if(!nm) return;
  try{ const all=noteSgAll(); delete all[nm];
    const o=((rec&&rec.o)||[]).map(x=>String(x).toLowerCase()), h=((rec&&rec.h)||[]).map(x=>String(x).toLowerCase());
    if(o.length || h.length) all[nm]={ o, h };   // re-added last, so the oldest names are first
    const ks=Object.keys(all); while(ks.length>300) delete all[ks.shift()];
    if(Object.keys(all).length) localStorage.setItem("ml_notesg", JSON.stringify(all)); else localStorage.removeItem("ml_notesg"); }catch(e){} }
/* v2.89: the × of an unchosen suggestion hides it for this name — no re-render, so the field keeps focus */
function noteSgHide(b, name){ const v=noteChipVal(b).toLowerCase(); const r=noteSgGet(name);
  if(v && !r.h.includes(v)) r.h.push(v); noteSgSet(name, r); b.remove(); }
/* the Note section, shared by both editors: attr names the data attributes each one wires.
   v2.68 (the household): the parts of the note that are suggestions show as SELECTED chips, always visible, under the field;
   the field holds only the rest (free text). The stored note = the selected parts, in order, then the free text. */
function noteSecHTML(note, name, a){
  /* v2.70 (the household): one wrapping line of tiles — every part of the note is a chosen tile (tap to remove, ×), then a
     small pencil entry; typed text becomes tiles at a comma, Enter or leaving the field. Unchosen suggestions show below
     while the entry has focus. The stored note = the chosen tiles in order, plus anything still in the entry. */
  const sg=noteSuggest(name), sgL=sg.map(x=>x.toLowerCase());
  const parts=noteParts(note), selL=parts.map(x=>x.toLowerCase());
  const chip=(x,on)=>noteChipHTML(a.chip, x, on, sgL.includes(x.toLowerCase()));
  return `<div class="ednotewrap" data-chipattr="${a.chip}"><div class="editsec edrow ednote"><span class="editsec-l">${t("Note")}</span><div class="edchips ednotesel">${parts.map(x=>chip(x,true)).join("")}<span class="ednotefree">${PENCIL_SVG(14)}<input ${a.input} class="edval ednotein" value="" maxlength="140" placeholder="${t("Add note")}" aria-label="${t("Note")}"></span></div></div>
      ${sg.length ? `<div class="edchips ednotechips">${sg.filter(x=>!selL.includes(x.toLowerCase())).map(x=>chip(x,false)).join("")}</div>` : ""}</div>`; }
function noteChipHTML(attr, x, on, isSg){ return `<button class="catchip${on?' on':''}${isSg?' ednote-sg':''}" ${attr}="${esc(x)}" aria-pressed="${on}">${esc(x)}<span class="ednotex" aria-hidden="true">×</span></button>`; }
function noteChipVal(c){ return c.getAttribute(c.closest(".ednotewrap").dataset.chipattr)||""; }
/* v2.68: the note as the editor shows it — the chosen tiles, in order, then the entry's text not yet made a tile */
function noteFromWrap(w){ if(!w) return "";
  const sel=[...w.querySelectorAll(".ednotesel .catchip")].map(noteChipVal);
  const inp=w.querySelector(".ednotein");
  return [...sel, ...noteParts(inp ? inp.value : "")].join(", ").slice(0,140); }
/* v2.65: a note chip toggles in place — no re-render, so the field keeps focus and the keyboard stays up.
   v2.70: a chosen tile is removed (a suggestion goes back below); a suggestion becomes a chosen tile before the entry */
function noteChipTap(b){ const w=b.closest(".ednotewrap"); if(!w) return "";
  const on=!b.classList.contains("on");
  if(!on && !b.classList.contains("ednote-sg")){ b.remove(); return noteFromWrap(w); }
  b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
  const dst=w.querySelector(on ? ".ednotesel" : ".ednotechips");
  if(dst){ if(on) dst.insertBefore(b, dst.querySelector(".ednotefree")); else dst.insertBefore(b, dst.firstChild); }
  return noteFromWrap(w); }
/* v2.88 (the household: "let me reorganise which note is shown first"): hold a chosen tile, then move, to drag it among the
   chosen tiles (v2.57's tile drag); release rebuilds the note in the new order and hands it to onNote. A quick tap still
   removes the tile (its own onclick); after a hold or a drag the click that follows is swallowed. */
function noteChipDrag(b, onNote, nameFn){
  let down=null, drag=null;
  b.oncontextmenu=e=>e.preventDefault();
  b.addEventListener("pointerdown", e=>{ b._noClick=false; if(!b.closest(".ednotesel, .ednotechips")) return; pressStart(); down={ x:e.clientX, y:e.clientY }; });
  b.addEventListener("pointermove", e=>{ if(!down) return; const dx=e.clientX-down.x, dy=e.clientY-down.y;
    if(!drag){ if(!longFired || Math.hypot(dx,dy)<=8) return;
      const w=b.closest(".ednotewrap"), sel=b.closest(".ednotesel");
      if(sel) drag=tileDragStart(b, e, sel, ".catchip", els=>{ const free=sel.querySelector(".ednotefree"); els.forEach(el=>sel.insertBefore(el, free)); onNote(noteFromWrap(w)); });
      else { const sg=b.closest(".ednotechips");   // v2.89: the suggestions reorder too — their order is saved for the name, the note is unchanged
        if(sg) drag=tileDragStart(b, e, sg, ".catchip", els=>{ els.forEach(el=>sg.appendChild(el));
          const nm=nameFn ? nameFn() : ""; const r=noteSgGet(nm); r.o=[...sg.querySelectorAll(".catchip")].map(c=>noteChipVal(c).toLowerCase()); noteSgSet(nm, r); }); }
      if(!drag){ down=null; return; } }
    tileDragMove(drag, e, dx, dy); });
  b.addEventListener("touchmove", e=>{ if(down && longFired) e.preventDefault(); }, { passive:false });
  const end=commit=>{ pressCancel(); const was=down; down=null;
    if(drag){ const d=drag; drag=null; tileDragEnd(d, commit); b._noClick=true; return; }
    if(was && longFired) b._noClick=true; };
  b.addEventListener("pointerup", ()=>end(true));
  b.addEventListener("pointercancel", ()=>end(false));
}
/* v2.70: the entry's text becomes tiles — split on commas; a part matching a suggestion selects it, one already chosen is
   skipped. keep: text after the last comma stays in the entry (typing a comma). wire(b) attaches a new tile's tap. */
function noteCommit(inp, wire, keep){ const w=inp.closest(".ednotewrap"); if(!w) return "";
  let txt=inp.value, rest="";
  if(keep){ const k=txt.lastIndexOf(","); if(k<0) return noteFromWrap(w); rest=txt.slice(k+1); txt=txt.slice(0,k); }
  const sel=w.querySelector(".ednotesel"), free=w.querySelector(".ednotefree"), attr=w.dataset.chipattr;
  noteParts(txt).forEach(x=>{ const xl=x.toLowerCase();
    if([...sel.querySelectorAll(".catchip")].some(c=>noteChipVal(c).toLowerCase()===xl)) return;
    const sg=[...w.querySelectorAll(".ednotechips .catchip")].find(c=>noteChipVal(c).toLowerCase()===xl);
    if(sg){ noteChipTap(sg); return; }
    const tmp=document.createElement("div"); tmp.innerHTML=noteChipHTML(attr, x, true, false);
    const b=tmp.firstChild; sel.insertBefore(b, free); if(wire) wire(b); });
  inp.value=rest.replace(/^\s+/,"");
  return noteFromWrap(w); }
var editWhereOpen=false, elseOpen=false;   // v2.22 the edit sheet's "Where to buy" section; the Shop page's "For other shops". var: renders read them at boot
/* v2.22 R17 where to buy it. "Away" is the shop you are at — a real saved store, not Home or an unknown place — and an
   item for ANOTHER shop is not "here". At home nothing is away, so everything is here. */
function awayStoreId(){ const s=activeStore(); return (s && s.id && isRealStore(s.id)) ? s.id : ""; }
/* v2.35 (the household's item 2): an item can be for several shops — `where` holds their ids joined by commas, so every
   place that copies an item keeps them without a change of shape */
function whereIds(i){ return String((i && i.where) || "").split(",").map(s=>s.trim()).filter(Boolean); }
function whereNames(ids){ return [...new Set(ids.map(w=>storeName(storeById(w))).filter(Boolean))]; }
function listHere(i){ const a=awayStoreId(), w=whereIds(i); return !a || !w.length || w.some(x=>sameShop(x, a)); }
/* v2.22 R16/R17 the tile's second line: which shop it is for (unless you are there) and its note */
function noteLine(i){ const a=awayStoreId(), w=whereIds(i), names=(a && w.some(x=>sameShop(x, a))) ? [] : whereNames(w);
  return [names.join(" "+t("or")+" "), String(i.note||"").trim()].filter(Boolean).join(" · "); }   // v3.55: "or" shown in the app's language
/* the same, for text that leaves the app (share, export) */
function noteSuffix(i){ const names=whereNames(whereIds(i)), n=String(i.note||"").trim();
  return (names.length ? " ("+names.join(" or ")+")" : "") + (n ? " — "+n : ""); }
/* v2.23 R19 who is shopping now. Opt-in, per phone (ml_sayshop): while you tick things off at a real shop, the list says
   so — the shop's name and when, nothing else — and finishing the shop takes it away. The others see it for 90 minutes. */
const SHOPPING_MS = TRIP_MS;
function sayShopOn(){ try{ return localStorage.getItem("ml_sayshop")==="1"; }catch(e){ return false; } }
function shoppingMark(){ const a=awayStoreId(); if(!sayShopOn() || !a || !me) return;
  const st=storeById(a), now=Date.now(), s={};
  for(const [k,v] of Object.entries(state.shopping||{})) if(v && now-(+v.at||0) < SHOPPING_MS) s[k]=v;   // old ones are dropped as we go
  s[me]={ store:storeName(st)||"a shop", at:now }; state.shopping=s; }
function shoppingClear(){ if(state.shopping && me && state.shopping[me]){ const s=Object.assign({}, state.shopping); delete s[me]; state.shopping=s; } }
function shoppingHTML(){ const s=state.shopping||{}, now=Date.now();
  const who=Object.keys(s).filter(m=>m!==me && s[m] && now-(+s[m].at||0) < SHOPPING_MS);
  if(!who.length) return "";
  return `<div class="shopnow" role="status">${who.map(m=>{ const mins=Math.max(1, Math.round((now-s[m].at)/60000));
    return `<span>${esc(m)} is shopping at ${esc(String(s[m].store||"a shop"))} · ${mins<60?`${mins} min`:`${Math.floor(mins/60)} h ${mins%60} min`} ago</span>`; }).join("")}</div>`; }
/* v2.23 R21 lists for occasions; off the screens since v3.96 (O: "remove occasion"). What was saved stays in state.templates, which is still
   read, merged, saved and backed up: don't take it out of those, or the sets are lost. */
/* v3.89 (the household, from the Shop mock-ups: "added while you shop, in its place with a new tag"): what someone else puts on
   the list while this phone is on a trip stands in its usual place with a New tag, and a line at the top counts it. Kept on
   this phone only (ml_trip); nothing about it is sent, and it makes no sound. The rules are in js/trip.js. */
var _trip, _tripAt = 0;   // var: render() reads it at boot
function tripGet(){ if(_trip === undefined){ try{ const T=JSON.parse(localStorage.getItem("ml_trip")||"null"); _trip = (T && T.n && typeof T.n==="object") ? T : null; }catch(e){ _trip=null; } } return _trip; }
function tripSet(T){ _trip=T; _tripAt=Date.now(); try{ if(T) localStorage.setItem("ml_trip", JSON.stringify(T)); else localStorage.removeItem("ml_trip"); }catch(e){} }
function tripNow(){ return tripOn(tripGet(), listCode, Date.now()); }
function tripSign(){ const was=tripNow(); if(was && Date.now()-_tripAt < 60000) return; tripSet(tripTouch(tripGet(), listCode, Date.now())); }   // written at most once a minute
/* location says you are at a shop, and said so lately: the trip has begun before the first tick */
function tripByPlace(){ if(shopMode && storeSel==="auto" && awayStoreId() && Date.now()-locState.ts < 30*60000) tripSign(); }
function tripHad(){ return tripNow() ? new Set((state.items||[]).map(i=>i.id)) : null; }   // what this phone held before a change arrives
function tripCame(had){ if(!had) return; const T=tripGet(), N=tripArrivals(T, had, state.items, me, Date.now(), listCode); if(N===T) return;
  tripSet(N); if(window.scrollY > 40) tickHold(document.body); }   // scrolled down: the line above and the new tile do not move what you are looking at
function tripIsNew(i){ return !i.checked && tripNow() && !!tripGet().n[i.id]; }
function tripLineHTML(items){ if(!tripNow()) return ""; const L=tripLine(tripGet(), items); if(!L.n) return "";
  const txt = !L.by ? tf("{n} new", { n:L.n }) : L.n===1 ? tf("1 new from {name}", { name:L.by }) : tf("{n} new from {name}", { n:L.n, name:L.by });
  return `<button class="tripnew" id="tripNew"><span role="status">${esc(txt)}</span><b>${t("Show")}</b></button>`; }
/* Show: goes to the first new item not shown yet (its category opens if it was closed). Every one in view with it counts as shown;
   the line then goes, or counts what is left */
function tripShow(){ if(!tripNow()) return; const T=tripGet();
  const left=state.items.filter(i=>!i.checked && T.n[i.id] && !T.n[i.id][1] && listHere(i));
  const tiles=()=>left.map(i=>({ id:i.id, e:[...app.querySelectorAll(`[data-pill="${CSS.escape(i.id)}"]`)].find(e=>e.offsetParent) })).filter(x=>x.e)
    .map(x=>({ id:x.id, y:x.e.getBoundingClientRect().top })).sort((a,b)=>a.y-b.y);
  let at=tiles();
  if(at.length<left.length){ const shut=new Set(left.filter(i=>!at.some(x=>x.id===i.id)).map(i=>catShown(i.cat)));
    if(collapse.cats.some(c=>shut.has(c))){ collapse.cats=collapse.cats.filter(c=>!shut.has(c)); localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); at=tiles(); } }
  if(!at.length) return;
  tripSet(tripSeen(T, at.filter(x=>x.y-at[0].y < innerHeight/2-140).map(x=>x.id))); render();
  const e=[...app.querySelectorAll(`[data-pill="${CSS.escape(at[0].id)}"]`)].find(e=>e.offsetParent);
  if(e) e.scrollIntoView({ block:"center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
let draftMain="", draftCatText="", pendingSubFocus=null, quickEdit=null;

const ALL_PICS = ["milk.png","cross.png","ramen.png","hammer.png"];
function ensureCats(){
  if(!Array.isArray(state.categories) || !state.categories.length){
    state.categories = (_freshList && _freshList===listCode ? CATS13 : DEFAULT_CATS).map(c=>({id:c.id,label:c.label,color:c.color,emoji:c.emoji,   // v2.33: a new list starts with the thirteen
      subs: c.id==="meat" ? MEAT_DEFAULT_SUBS.map(s=>({...s})) : [] }));
  }
  const DEF_IMG = DEFAULT_CAT_IMG;
  state.categories.forEach(c=>{
    if(!Array.isArray(c.subs)){ c.subs = c.id==="meat" ? MEAT_DEFAULT_SUBS.map(s=>({...s})) : []; }
    if(c.img===undefined && DEF_IMG[c.id]){ c.img = DEF_IMG[c.id]; }   // seed default picture icons
  });
}
function catList(){ ensureCats(); return state.categories; }
function CAT(id){ return catList().find(c=>c.id===id) || DEFAULT_CATS.find(c=>c.id===id) || CATS13.find(c=>c.id===id) || DEFAULT_CATS[DEFAULT_CATS.length-1]; }
/* v2.17: the category an item is SHOWN under. An item whose category is gone (another phone removed it while this
   one added to it, or older data) shows under Others — or the last category, if Others itself was removed —
   instead of vanishing from the list while still counted in "N to buy". Display only: the stored category is left
   alone, so nothing is rewritten while the categories may still be arriving. var, not let: boot-order rule. */
var _catShownMemo = null;
function catShown(id){ const cs=(Array.isArray(state.categories) && state.categories.length) ? state.categories : catList();   // catList() re-checks every category per call; this runs per item per category
  if(!_catShownMemo || _catShownMemo.cs!==cs || _catShownMemo.n!==cs.length)
    _catShownMemo={ cs, n:cs.length, ids:new Set(cs.map(c=>c.id)), fb:((cs.find(c=>c.id==="others")||cs[cs.length-1])||{}).id };
  return _catShownMemo.ids.has(id) ? id : _catShownMemo.fb; }
const DARK_VARIANTS = { "ramen.png":"ramen-dark.png" };
/* v4.14: where the mark is the button itself, or an item's only picture, it shows whatever Icons, Categories says */
function catIconSure(cat, s){ return catIcon(cat, s, true); }
function catIcon(cat, s, sure){ s=s||16;
  if(!sure && !catEmojiOn()) return "";                               // v1.16 hide category icons entirely when off — emoji AND images (fresh/asian)
  if(iconStyle()==="drawn" && cat && CAT_IDS.has(cat.id)) return `<span class="cdraw" style="color:${autoShade("cat", cat.color)};width:${s+2}px;height:${s+2}px">${catMarkSVG(cat.id)}</span>`;
  if(cat && cat.img){
    return `<img class="cicon" src="${esc(dispImg(cat.img))}" style="width:${s}px;height:${s}px" alt="" />`; }
  return `<span style="font-size:${(s-1)}px;line-height:1">${(cat&&cat.emoji)||"🛒"}</span>`; }
const ICON_PRESETS = [
  {img:"milk.png"},{img:"cross.png"},{img:"ramen.png"},{img:"hammer.png"},
];
/* v4.14 (O, Tile style): how an item's tile is filled, here and in the + sheet, the fridge photo and Running low: as Advanced tile look says, or the same colour or soft as everywhere */
function itemFill(){ const s=tileSty(); return s==="colour" ? "full" : s==="soft" ? "soft" : fillMode(); }
function softStyle(c){ return `background:color-mix(in srgb, ${c} 15%, var(--card));border:1.5px solid transparent;color:var(--text);--illbg:transparent;`; }
/* an item's subcategory within its category: explicit item.sub if valid, else keyword guess for meat, else null */
function effectiveSub(item, cat){
  if(!cat || !cat.subs || !cat.subs.length) return null;
  if(item.sub && cat.subs.some(s=>s.id===item.sub)) return item.sub;
  if(cat.id==="meat"){ const g=meatSub(item.name); return cat.subs.some(s=>s.id===g) ? g : null; }
  return null;
}

/* dynamic label→id map so renamed categories still parse on paste */
function labelMap(){ const m={}; DEFAULT_CATS.forEach(c=>m[c.label.toLowerCase()]=c.id); CATS13.forEach(c=>m[c.label.toLowerCase()]=c.id);
  catList().forEach(c=>m[c.label.toLowerCase()]=c.id);
  Object.assign(m,{veg:"vegetable",vegetables:"vegetable",veggies:"vegetable",fruits:"fruit"}); return m; }
function parseInput(text){ return parseLines(text, labelMap()); }   // v2.46: the parser is js/parse.js

/* ---- Firebase ---- */
/* v2.49 (architecture review S9): the list document carries the shape's version. A phone running an older app that sees a
   NEWER version stops writing (it would overwrite fields it does not know) and asks to be updated. The next data-shape
   change (v2.51, items saved one by one) raises it.
   v2.51: version 2 — items carry `ts` and removals `itemTomb`; a v2.49/v2.50 phone seeing v2 stops writing and asks to update.
   v2.58: version 3 — the items live in items/{id} (the list record names it in `parts`); a phone on v2.49–v2.57 seeing 3 stops
   writing ("Update now"). Lists not yet split keep being written as v:2 — so save() writes `v: splitOn() ? 3 : 2`, never LIST_V blindly.
   v2.75: version 4 — Regulars, prices and spending live in records too (regulars/{rid}, prices/{pid}, spend/{sid}, named in
   `parts`); a phone on v2.58–v2.74 seeing 4 stops writing ("Update now"), so none of them writes Regulars into the record's
   old array, which nobody reads any more. save() writes 4 once any of the three has moved, else 3 (split) or 2. */
const LIST_V = 4;
function splitOn(){ return (state.parts||[]).includes("items") && canSplit(); }
/* v2.75 (S8 step 3): the parts that move after the items, and whether one has moved on this list */
const MOVED_PARTS = ["regulars", "prices", "spend"];
function partOn(n){ return (state.parts||[]).includes(n) && canSplit(); }
/* v2.75: a record id from a key — the same on every phone. Firestore forbids "/" and very long ids */
function docId(s){ const e = encodeURIComponent(String(s)); if(e.length <= 300) return e;
  let h = 0x811c9dc5; const str = String(s); for(let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return e.slice(0, 200) + "~" + h.toString(36); }
/* v2.75: the parts' listeners' state, like the items' (var: boot-order rule). _remoteParts[n]: id → signature of what the server
   holds; _partsSeen[n]: a first server snapshot came; _frozenParts[n]: the list record's old array(s), kept as written (the backup) */
var unsubParts = {}, _remoteParts = {}, _partsSeen = {}, _frozenParts = {}, _partPend = {}, _migratingParts = "";
/* v2.58 (S8 step 2): the items listener's state. var: boot-order rule. _remoteItems: id → {sig, ts} or {gone} of what the server
   holds (the last items snapshot); _frozenItems/_frozenTomb: the list record's old items array, kept as written (the backup) */
var _itemsSeen=false, unsubItems=null, _remoteItems=new Map(), _frozenItems=null, _frozenTomb=null, _lastDocSig="", _lastDocSent="", _migrating="", itemsPend=false, docPend=false;
/* v2.51 (S8): each item is merged on its own. _itemSigs holds what every item was at this phone's last merge; save() stamps
   (ts) the items that changed since and tombstones the ones that went, and subscribe() merges the server's items with ours,
   the newer copy winning. The rules live in js/merge.js. */
var _itemSigs = _itemSigs || new Map(), _itemSigsFor = _itemSigsFor || "";   // var + keep: resetItemSigs() already ran at boot, above this line — re-initialising here would drop that
function resetItemSigs(){ _itemSigs = new Map((state.items||[]).filter(i=>i && i.id!=null).map(i=>[String(i.id), itemSig(i)])); _itemSigsFor = listCode; }
var _newerData = false;   // var: render reads it at boot
let db=null, listRef=null, applyingRemote=false, unsub=null;
/* v3.73: one window at a time, and a stopped database client replaced — see winClaim. var: boot-order rule */
var _dbApp = null, _winId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), _aside = false, _dbTries = [], _dbWait = 0, _dbDown = false, _srvBase = null, _unsent = null;
let netOnline = (typeof navigator!=="undefined" && "onLine" in navigator) ? navigator.onLine : true;
let syncing=false, fromCache=false;
var saveDiag = { last:0, max:0 }, _pendSince = 0;   // v2.57: how long the last save waited (Settings › Help › Connection check)
let dirtyIds = new Set();   // items changed locally, not yet confirmed by server
function markDirty(id){ if(id) dirtyIds.add(id); }
function subscribe(){
  if(unsub){ try{ unsub(); }catch(e){} unsub=null; }
  if(unsubItems){ try{ unsubItems(); }catch(e){} unsubItems=null; }
  Object.values(unsubParts).forEach(f => { try{ f(); }catch(e){} }); unsubParts = {};   // v2.75
  homeListen();   // v4.11
  stylesStop();   // v3.47: the list's style records
  socStop();   // likes and dislikes: js/recipes.js listens again when a recipe is opened
  _remoteItems=new Map(); _frozenItems=null; _frozenTomb=null; _lastDocSig=""; docPend=false; itemsPend=false; _itemsSeen=false;
  _remoteParts = {}; _partsSeen = {}; _frozenParts = {}; _partPend = {}; _srvSeen = {};
  if(!db || _hold) return;
  listRef = ref("lists", listCode);
  unsub = listen(listRef, snap => {
    docPend = snap.metadata.hasPendingWrites; setSyncing();
    fromCache = snap.metadata.fromCache;
    if(snap.exists() && !snap.metadata.hasPendingWrites){ const d = snap.data(); _docAny = listCode;
      if(_lastDocSig && canon(unsentPick(d)) !== _lastDocSent) _lastDocSig = "";   // someone else has changed the record since this phone wrote it: putting it back as it was is a change again
      _newerData = (+d.v||0) > LIST_V;
      if(_newerData){ swMsg({ t:"release" }); render(); return; }   // v3.20: a newer app wrote this list — this phone must not wait a day   // v2.49 S9: a newer app's data — leave state alone, show the update card
      /* v2.58: a split list — the items listener owns state.items/itemTomb; the record's old array is kept frozen (the backup) */
      const split = Array.isArray(d.parts) && d.parts.includes("items") && canSplit();
      if(split){ _frozenItems = d.items||[]; _frozenTomb = d.itemTomb||{}; }
      /* v2.75: a moved part — its listener owns it in state; the record's old array is kept frozen (the backup) */
      const moved = n => split && d.parts.includes(n);
      if(moved("regulars")) _frozenParts.regulars = { buyAgain:d.buyAgain||[], baTomb:d.baTomb||{} };
      if(moved("prices")) _frozenParts.prices = d.prices||{};
      if(moved("spend")) _frozenParts.spend = Array.isArray(d.spend) ? d.spend : [];
      const mg = moved("regulars") ? { list:state.buyAgain||[], tomb:state.baTomb||{} } : baMerge(d.buyAgain||[], d.baTomb||{}, state.buyAgain||[], state.baTomb||{});   // A24 conflict-free Buy-again
      const mgPurch = purchMerge(d.purch||{}, purch||{});                                        // B4 shared restock history (union merge)
      /* v2.09: prices rides along like plan does. This line rebuilds state from a fixed shape, so a field it does not name is wiped by the next snapshot (CLAUDE.md, the fixed-shape trap). */
      const rv = +d.v || 0;
      /* v2.51: item by item. A list written by merging phones (v2+), on a phone that has merged it before (mv 2+): an item only
         this phone has was added before the other phone saw it — keep it. Otherwise only this phone's own unsent change is kept:
         an older app may have removed it without a tombstone. */
      const trust = rv >= 2 && (+state.mv || 0) >= 2;
      const mi = split ? { items:state.items||[], tomb:state.itemTomb||{} } : mergeItems(d.items||[], d.itemTomb||{}, state.items||[], state.itemTomb||{}, id => trust || dirtyIds.has(id));
      const had = split ? null : tripHad();   // v3.89
      const homeWas = state.plan;
      state = { items:mi.items, itemTomb:mi.tomb, mv:rv, parts: Array.isArray(d.parts) ? d.parts : [], clr:(d.clr && typeof d.clr==="object") ? d.clr : {}, buyAgain:mg.list, baTomb:mg.tomb, stores:d.stores||[], storeMeta:d.storeMeta||{}, members:d.members||[], categories:d.categories||null, name:d.name||"", baMeta:d.baMeta||{label:"Buy again",emoji:"↩",img:"",pos:99}, predictReset:d.predictReset||0, purch:mgPurch, plan: d.plan || {days:{},recipes:[]}, prices: moved("prices") ? (state.prices||{}) : (d.prices||{}), aisle: d.aisle||{}, memb: d.memb||{}, shopping: d.shopping||{}, templates: Array.isArray(d.templates)?d.templates:[], spend: moved("spend") ? (Array.isArray(state.spend)?state.spend:[]) : (Array.isArray(d.spend)?d.spend:[]), looks: (d.looks && typeof d.looks==="object") ? d.looks : {}, aislemap: (d.aislemap && typeof d.aislemap==="object") ? d.aislemap : {}, feedPins: (d.feedPins && typeof d.feedPins==="object") ? d.feedPins : {}, feedAt: +d.feedAt||0 };   // v3.19 feedPins / feedAt: shelf prices
      homeFit(state, atHome() ? null : homeWas);   // v4.11
      _srvBase = { code:listCode, json:JSON.stringify(unsentPick(listDoc(state))) };   // v3.73: before what was not sent is put back
      const back = _unsent && _unsent.code === listCode ? unsentPut(state, JSON.parse(_srvBase.json), _unsent.f) : 0; _unsent = null;
      resetItemSigs(); tripCame(had);
      /* v2.75: another phone cleared prices / spending (state.clr): drop what this phone still holds from before it */
      if(partOn("prices")) partMerge("prices", []); if(partOn("spend")) partMerge("spend", []);
      purch = state.purch;                                                                        // keep the working ref pointed at the shared copy
      if(!state.name){ const ln=(getLists().find(l=>l.code===listCode)||{}).name; if(ln){ state.name=ln; save(); } }
      if(dropTube() || back) save(); aiAdopt();
      if(state.name) rememberList(listCode, state.name);
      if(_addMe === listCode && !fromCache){ _addMe = ""; const add = addMember(me); if(add) save(); showToast(tf("You're on {x}", { x:state.name || t("this list") })); }   // joined with an invite: the name goes on once the list is here
      if((state.predictReset||0) > _predReset) applyPredictReset(state.predictReset);   // household-wide predictions reset propagated via the synced epoch
      // converge: if our merged view holds Buy-again / restock history the server was missing, write it back once
      if((!moved("regulars") && baSig(mg.list, mg.tomb) !== baSig(d.buyAgain||[], d.baTomb||{})) || purchSig(state.purch||{}) !== purchSig(d.purch||{}) || (!split && itemsSig(mi.items, mi.tomb) !== itemsSig(d.items||[], d.itemTomb||{}))) save();
      if(split){ startItems(); MOVED_PARTS.forEach(n => { if(moved(n)) startPart(n); }); maybeMigrateParts(d, snap); maybeClearFrozen(); } else maybeMigrate(d, snap);
      stylesStart(); if(!fromCache) _docSeen = listCode; }   // v3.47: the styles as records, where the rules allow it
      if(snap.exists() && !snap.metadata.hasPendingWrites && !fromCache) feedRefreshSoon();   // v3.19: once per launch, after the list loaded from the server
    else if(snap.exists() && snap.metadata.hasPendingWrites){ /* keep local optimistic state */ }
    if(!syncing && !fromCache) dirtyIds.clear();   // v2.51: after the merge, which reads it
    ensureCats();
    try { localStorage.setItem(LS.cache, cacheText(state)); } catch(e){}
    applyingRemote = true; renderKeepingAdd(); applyingRemote = false;   // v1.45: never tear down a focused search bar mid-add
  }, err => {
    /* v2.44 (members by account): refused — maybe not on this list yet; accessCheck() tries to join (and re-subscribes).
       Expected now, so not logged as an error (the crash reporter would send it) */
    if(/permission/i.test(String((err && (err.code||err.message)) || ""))){ listDenied = true; lockedNow(); _accessFor = ""; accessCheck(); return; }
    console.error(err);
    showToast("⚠︎ Can't read database — publish Firestore rules"); }, { includeMetadataChanges:true });
  listDenied = false;
}
/* v2.58: "Saving…" while either listener has a write outstanding; v2.57's timing runs on the combined flag */
function setSyncing(){ const pend = docPend || itemsPend || Object.values(_partPend).some(Boolean);   // v2.75: and the parts' listeners
  if(pend && !syncing) _pendSince = Date.now();
  else if(!pend && syncing && _pendSince){ const w = Date.now() - _pendSince - _hiddenMs(_pendSince);   // v2.59: time locked or in the background does not count
    saveDiag.last = Math.max(0, w); saveDiag.max = Math.max(saveDiag.max, saveDiag.last); }
  syncing = pend; }
/* v3.39 (the household: a phone showed a months-old app until it was closed and opened again — an iPhone can keep a home-screen app
   alive that long): when the app comes back after a minute or more in the background, and every 6 hours while open, it asks for
   the page (through the service worker, so a phone holding a staged release keeps holding it). A newer one reloads the app at once
   when nothing is in hand (no sheet, no typing, nothing waiting to be saved); otherwise "Update ready" waits in the header. */
var _updReady = "", _updBusy = false, _updHidAt = 0;
function updChip(){ return _updReady ? `<button class="syncchip upd" id="updReady">${t("Update ready")}</button>` : ""; }
function updSafe(){ return !addOpen && !fanIsOpen() && !photoAskOpen() && !(MISS && MISS.isOpen()) && !editing && !typingNow() && !syncing && !shopPick && !_whichOpen && !listsOpen && !planTimersHeld(); }
function updCheck(){
  if(_updBusy || (typeof navigator !== "undefined" && navigator.onLine === false)) return; _updBusy = true;
  fetch("/index.html", { cache:"no-store" }).then(r => r.ok ? r.text() : "").then(txt => {
    const v = (String(txt).match(/js\/app\.js\?v=([0-9.]+)/) || [])[1] || "";
    if(v && "v"+v !== APP_VERSION){ _updReady = "v"+v; if(updSafe()) reloadHere(); else softRender(); } })
  .catch(()=>{}).then(()=>{ _updBusy = false; }); }
if(typeof document !== "undefined"){
  document.addEventListener("visibilitychange", ()=>{ if(document.hidden){ _updHidAt = Date.now(); return; }
    if(_updHidAt && Date.now() - _updHidAt >= 60000) updCheck(); _updHidAt = 0; });
  setInterval(()=>{ if(!document.hidden) updCheck(); }, 6*3600*1000); }
/* v2.59: how long the app was hidden (phone locked, another app) since a moment — the save timer leaves it out */
var _hidSince = 0, _hidSpans = [];
function _hiddenMs(from){ let ms = 0; for(const [a,b] of _hidSpans){ if(b > from) ms += b - Math.max(a, from); }
  if(_hidSince) ms += Date.now() - Math.max(_hidSince, from); return ms; }
if(typeof document !== "undefined") document.addEventListener("visibilitychange", ()=>{
  if(document.hidden){ _hidSince = Date.now(); }
  else if(_hidSince){ _hidSpans.push([_hidSince, Date.now()]); _hidSpans = _hidSpans.slice(-20); _hidSince = 0; } });
/* v2.58 (S8 step 2): a split list's items, lists/{code}/items/{id}, one record each; a removal is the record {id, gone} */
function startItems(){
  if(unsubItems || !canSplit()) return;
  const c = col("lists", listCode, "items");
  unsubItems = listenAll(c, snap => {
    itemsPend = snap.metadata.hasPendingWrites; setSyncing();
    const remote=[], remoteTomb={}; _remoteItems = new Map();
    snap.docs.forEach(doc => { const x = doc.data() || {};
      if(x.gone){ remoteTomb[doc.id] = +x.gone; _remoteItems.set(doc.id, { gone:+x.gone }); }
      else { remote.push(x); _remoteItems.set(doc.id, { sig:itemSig(x), ts:+x.ts||0 }); } });
    if(!snap.metadata.hasPendingWrites){ _itemsSeen = true; if(!snap.metadata.fromCache) _srvSeen.items = true;   // v2.94: the server itself answered
      /* in a split list every phone is v3-aware and an item is never deleted without a tombstone, so an item only this
         phone has is an unsent add — keep it */
      const mi = mergeItems(remote, remoteTomb, state.items||[], state.itemTomb||{}, () => true);
      const had = tripHad(); state.items = mi.items; state.itemTomb = mi.tomb; resetItemSigs(); tripCame(had);   // v3.89: what is new since the trip began
      const differs = mi.items.some(it => { const r = _remoteItems.get(String(it.id)); return !r || r.gone || r.sig !== _isig(it) || r.ts !== (+it.ts||0); })
        || Object.keys(mi.tomb||{}).some(id => { const r = _remoteItems.get(id); return !r || !r.gone; });
      if(differs) save(); maybeClearFrozen(); }
    if(!itemsPend && !snap.metadata.fromCache) dirtyIds.clear();
    ensureCats();
    try { localStorage.setItem(LS.cache, cacheText(state)); } catch(e){}
    applyingRemote = true; renderKeepingAdd(); applyingRemote = false;
  }, err => { console.error(err); }, { includeMetadataChanges:true });
}
/* v2.58 (S8 step 2): move a v2 list's items into records of their own, once per list per launch. Why this order is safe:
   each copy is keyed by the item's id, so repeating it (a second phone, a retry) writes the same records again; `parts`
   is written LAST, only after the whole batch landed, so until then every phone still reads the one record; the old items
   array stays in the list record, frozen, as the backup until step 4; and v:3 makes v2.49–v2.57 phones read-only, so none
   of them can write items into the old array that nobody reads any more. A refused batch (rules not yet published) leaves
   the list exactly as it was; it is tried again at the next opening. */
function maybeMigrate(d, snap){
  if(!canSplit() || _newerData || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
  if((+d.v||0) !== 2 || (Array.isArray(d.parts) && d.parts.includes("items")) || _migrating === listCode) return;
  if(!configured || !listRef) return;   // the same test save() uses before it writes
  _migrating = listCode;
  forceSnapshot();
  const code = listCode;
  const writes = (state.items||[]).filter(it => okItemId(String(it && it.id))).map(it => ({ ref: ref("lists",code,"items",String(it.id)), data:Object.assign({}, it, { id:String(it.id) }) }))
    .concat(Object.entries(state.itemTomb||{}).filter(([id]) => okItemId(id)).map(([id,t]) => ({ ref: ref("lists",code,"items",id), data:{ id, gone:+t } })));
  putMany(writes).then(() => { if(listCode !== code) return;
    state.parts = Array.from(new Set([...(state.parts||[]), "items"]));
    _frozenItems = state.items.map(i => Object.assign({}, i)); _frozenTomb = Object.assign({}, state.itemTomb||{});
    _lastDocSig = ""; startItems(); return save(); })
  .catch(e => { console.warn("[split] not moved yet", e && (e.code||e.message)); _migrating = ""; });
}
/* v2.75 (S8 step 3): Regulars, prices and spending as records of their own — lists/{code}/regulars/{rid} (one Regular + k, its
   baKey; a removal {k, gone}), prices/{pid} ({k, recs}) and spend/{sid} (one entry as is). Records are never deleted. */
function _psig(o){ return JSON.stringify(o, (k, v) => (v && typeof v === "object" && !Array.isArray(v)) ? Object.keys(v).sort().reduce((a, x) => { a[x] = v[x]; return a; }, {}) : v); }
function _pclean(o){ return JSON.parse(JSON.stringify(o)); }   // no undefined in a record (Firestore refuses it)
/* every record a part holds in this phone's state: [id, data] */
function partRecords(n){
  if(n === "regulars") return (state.buyAgain||[]).map(e => { const k = baKey(e); return [docId(k), _pclean(Object.assign({}, e, { k }))]; })
    .concat(Object.entries(state.baTomb||{}).map(([k, t]) => [docId(k), { k, gone:+t }]));
  if(n === "prices") return Object.entries(state.prices||{}).filter(([k, r]) => k && Array.isArray(r)).map(([k, r]) => [docId(k), { k, recs:_pclean(r) }]);
  if(n === "spend") return (Array.isArray(state.spend) ? state.spend : []).filter(e => e && e.t).map(e => [docId(String(e.t)), _pclean(e)]);
  return []; }
/* the writes a part needs: every record whose signature differs from what the server holds (all of them when `all`) */
function partWrites(n, code, all){ const r = _remoteParts[n] || new Map(), seen = new Set(), out = [];
  partRecords(n).forEach(([id, data]) => { if(!id || seen.has(id)) return; seen.add(id);
    if(all || r.get(id) !== _psig(data)) out.push({ ref: ref("lists", code, n, id), data }); });
  return out; }
/* the server's records merged with this phone's state */
function partMerge(n, recs){
  if(n === "regulars"){ const list = [], tomb = {};
    recs.forEach(x => { if(!x || typeof x.k !== "string") return;
      if(x.gone) tomb[x.k] = Math.max(tomb[x.k]||0, +x.gone); else { const e = Object.assign({}, x); delete e.k; list.push(e); } });
    const mg = baMerge(list, tomb, state.buyAgain||[], state.baTomb||{}); state.buyAgain = mg.list; state.baTomb = mg.tomb; return; }
  if(n === "prices"){ const P = {}, mine = (state.prices && typeof state.prices === "object") ? state.prices : {};
    recs.forEach(x => { if(x && typeof x.k === "string" && Array.isArray(x.recs)) P[x.k] = x.recs; });
    const out = {};
    const clr = +((state.clr||{}).prices) || 0;   // v2.75: "forget every price" / "empty the list" — records from before it stay on the server, unread
    new Set([...Object.keys(P), ...Object.keys(mine)]).forEach(k => { const m = new Map();
      /* the same receipt line read twice is one record (priceRecord's rule: date, shop and price), the newest kept */
      [...(P[k]||[]), ...(Array.isArray(mine[k]) ? mine[k] : [])].forEach(r => { if(!r || (+r.t||0) <= clr) return; const key = [r.d, r.sn, Math.round((+r.p||0)*100)].join("|"); const o = m.get(key); if(!o || (+r.t||0) > (+o.t||0)) m.set(key, r); });
      const a = [...m.values()].sort((a, b) => (a.t||0) - (b.t||0)).slice(-PRICE_PER_ITEM); if(a.length) out[k] = a; });
    state.prices = out; return; }
  if(n === "spend"){ const m = new Map(), clr = +((state.clr||{}).spend) || 0;
    [...recs, ...(Array.isArray(state.spend) ? state.spend : [])].forEach(e => { if(e && e.t && +e.t > clr) m.set(e.t, e); });
    state.spend = [...m.values()].sort((a, b) => (a.t||0) - (b.t||0)).slice(-SPEND_MAX); } }   // the cap is for what this phone holds; the records stay
function startPart(n){
  if(unsubParts[n] || !canSplit()) return;
  const code = listCode, c = col("lists", code, n);
  unsubParts[n] = listenAll(c, snap => {
    _partPend[n] = snap.metadata.hasPendingWrites; setSyncing();
    const m = new Map(), recs = [];
    snap.docs.forEach(doc => { const x = doc.data() || {}; m.set(doc.id, _psig(x)); recs.push(x); });
    _remoteParts[n] = m;
    if(!snap.metadata.hasPendingWrites){ _partsSeen[n] = true; if(!snap.metadata.fromCache) _srvSeen[n] = true;
      partMerge(n, recs);
      if(partWrites(n, code).length) save();   // this phone holds something the server lacks
      maybeClearFrozen(); }
    try { localStorage.setItem(LS.cache, cacheText(state)); } catch(e){}
    applyingRemote = true; renderKeepingAdd(); applyingRemote = false;
  }, err => { console.error(err); }, { includeMetadataChanges:true });
}
/* v2.75 (S8 step 3): move a split (v3) list's Regulars, prices and spending into records, the same way and for the same
   reasons as maybeMigrate: a backup first, the records in one batch, and only after it landed `parts` and v:4. A refused
   batch leaves the list as it was; it is tried again at the next opening. A list with none of the three yet is left as v3
   (nothing to move; moved at a later opening once it has some). */
function maybeMigrateParts(d, snap){
  if(!canSplit() || _newerData || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
  if((+d.v||0) !== 3 || !Array.isArray(d.parts) || !d.parts.includes("items") || _migratingParts === listCode) return;
  if(!configured || !listRef) return;
  const todo = MOVED_PARTS.filter(n => !d.parts.includes(n)); if(!todo.length) return;
  const code = listCode, writes = [].concat(...todo.map(n => partWrites(n, code, true)));
  if(!writes.length) return;
  _migratingParts = code;
  forceSnapshot();
  putMany(writes).then(() => { if(listCode !== code) return;
    state.parts = Array.from(new Set([...(state.parts||[]), ...todo]));
    if(todo.includes("regulars")) _frozenParts.regulars = { buyAgain:(state.buyAgain||[]).map(e => Object.assign({}, e)), baTomb:Object.assign({}, state.baTomb||{}) };
    if(todo.includes("prices")) _frozenParts.prices = JSON.parse(JSON.stringify(state.prices||{}));
    if(todo.includes("spend")) _frozenParts.spend = (Array.isArray(state.spend) ? state.spend : []).map(e => Object.assign({}, e));
    _lastDocSig = ""; todo.forEach(startPart); return save(); })
  .catch(e => { console.warn("[split] parts not moved yet", e && (e.code||e.message)); _migratingParts = ""; });
}
/* v2.94 (S8 step 4): empty the list record's frozen copies of the moved parts, once every entry in them is confirmed on the
   server as a record of its own (this phone has had a server snapshot of the items and of each part). A local backup first.
   Idempotent: the next snapshot brings empty arrays, so there is nothing left to clear; a second phone writes the same. */
var _clearingFrozen = "";
/* v2.94: which listeners have had an answer from the SERVER (not this phone's cache) since the list opened — the old copies are
   only cleared against what the server is known to hold. var: boot-order rule */
var _srvSeen = {};
function maybeClearFrozen(){
  if(!_srvSeen.items || MOVED_PARTS.some(n => !_srvSeen[n])) return;
  if(!canSplit() || _newerData || !configured || !listRef || _clearingFrozen === listCode) return;
  if(!splitOn() || !MOVED_PARTS.every(partOn) || (+state.mv||0) !== 4) return;
  if(!_itemsSeen || !MOVED_PARTS.every(n => _partsSeen[n])) return;
  const fz = _frozenParts, rg = fz.regulars || {}, fi = _frozenItems || [], ft = _frozenTomb || {};
  const fb = rg.buyAgain || [], fbt = rg.baTomb || {}, fp = fz.prices || {}, fs = Array.isArray(fz.spend) ? fz.spend : [];
  if(!fi.length && !Object.keys(ft).length && !fb.length && !Object.keys(fbt).length && !Object.keys(fp).length && !fs.length) return;
  const why = (() => {
    const ids = fi.map(it => String(it && it.id)).concat(Object.keys(ft)).filter(okItemId);
    if(ids.some(id => !_remoteItems.has(id))) return "an item is not on the server yet";
    const has = (n, id) => !!(_remoteParts[n] && _remoteParts[n].has(id));
    if(fb.some(e => e && !has("regulars", docId(baKey(e)))) || Object.keys(fbt).some(k => !has("regulars", docId(k)))) return "a Regular is not on the server yet";
    if(Object.entries(fp).some(([k, r]) => k && Array.isArray(r) && !has("prices", docId(k)))) return "a price is not on the server yet";
    if(fs.some(e => e && e.t && !has("spend", docId(String(e.t))))) return "a spending entry is not on the server yet";
    return ""; })();
  if(why){ console.warn("[split] old copies kept: " + why); return; }
  _clearingFrozen = listCode;
  forceSnapshot();
  _frozenItems = []; _frozenTomb = {};
  _frozenParts.regulars = { buyAgain:[], baTomb:{} }; _frozenParts.prices = {}; _frozenParts.spend = [];
  _lastDocSig = "";   // the signature zeroes the moved fields, so emptying them alone would not count as a change
  save();
  console.info("[split] old copies cleared");
}
/* the signature as the record holds it: its id is always a string (a local id may be a number) */
function _isig(it){ return itemSig(Object.assign({}, it, { id:String(it.id) })); }
function okItemId(id){ return !!id && id.length <= 64 && !id.includes("/"); }
/* v2.44 (architecture review A2, members by account): who may open a list is kept beside it in access/{code}
   (firebase/firestore.rules). Until the owner publishes those rules every write here is refused — shrugged off quietly. */
var _accessFor = "", accessInfo = null, accessDenied = "", listDenied = false, accessBusy = null;
/* locked out = the list read AND the join were both refused; they finish in either order, so both call this */
var _lockToast = "";
function lockedNow(){ if(!(accessDenied===listCode && listDenied)) return;
  if(_lockToast!==listCode){ _lockToast=listCode; showToast(ACCESS_LOCKED); } render(); }
/* …and it stays on screen: a toast is gone in under two seconds, too soon for "this list is closed to you" */
function newerDataHTML(){ return _newerData ? `<div class="installcard" id="newerNote" role="alert"><div class="ic-t">${t("This list was saved by a newer version of the app")}</div><div class="ic-b">${t("Your changes stay on this phone until it updates. Close the app completely and open it again.")}</div><div class="ic-btns"><button class="newlist" id="newerReload">${t("Update now")}</button></div></div>` : ""; }   // v2.49 S9
function lockedHTML(){ if(!(accessDenied===listCode && listDenied && _auth && _auth.currentUser)) return "";
  return `<div class="installcard" id="lockNote" role="alert"><div class="ic-t">${t("This list is closed to this phone")}</div><div class="ic-b">${esc(t(ACCESS_LOCKED))}</div><div class="ic-btns"><button class="newlist" id="lockJoin">${t("Join with a link")}</button></div></div>`; }
const ACCESS_LOCKED = "You're not on this list any more, or its link has changed. Ask someone on it for a new link.";
function accessRef(){ return db ? ref("access", listCode) : null; }
function isPermErr(e){ return /permission/i.test(String((e && (e.code||e.message)) || "")); }
/* js/invite.js has just read or changed the record at the server */
function accessKnown(code, d){ if(code!==listCode) return; accessDenied=""; accessInfo={ names:d.names||{}, acl:d.acl||{}, openUntil:d.openUntil||0, joinKey:d.joinKey||"" }; addrSet(); }
function accessCheck(){ const u=_auth && _auth.currentUser, ref=accessRef(); if(!u || !ref || _hold) return;
  const code=listCode, uid=u.uid, key=code+"|"+uid; if(_accessFor===key) return; _accessFor=key;
  let off=null, done=false;
  const stop=()=>{ done=true; try{ if(off) off(); }catch(e){} };
  const join=()=>{ let k=""; try{ k=localStorage.getItem("ml_jk_"+code)||""; }catch(e){}
    const part={ acl:{[uid]:true}, names:{[uid]:me||""} }; if(k) part.joinProof={[uid]:k};
    Promise.resolve().then(()=>put(ref, part, true)).then(()=>{ if(code!==listCode) return;
        accessDenied=""; _accessFor=""; accessCheck(); subscribe(); })
      .catch(e=>{ if(code!==listCode || !isPermErr(e)) return; accessDenied=code; lockedNow(); }); };
  const got=(s)=>{ if(done) return; if(code!==listCode){ stop(); return; }
    const old = !!(s && s.metadata && s.metadata.fromCache);   // this phone's own copy comes first, and may be days old: it is shown, and the server's follows
    if(old && !s.exists()) return; if(!old) stop();
    if(!s || !s.exists || !s.exists()){
      const jk=newKey();
      Promise.resolve().then(()=>put(ref, { acl:{[uid]:true}, names:{[uid]:me||""}, joinKey:jk, openUntil:Date.now()+30*864e5 }))
        .then(()=>{ try{ localStorage.setItem("ml_jk_"+code, jk); }catch(e){} if(code!==listCode) return; accessDenied=""; _accessFor=""; accessCheck(); subscribe(); }).catch(()=>{});   // v2.99: a list with no record is refused until it exists — read it again now, as join() does
      return; }
    const d=s.data()||{};
    if(old){ if(!listDenied && d.acl && d.acl[uid]===true){ accessKnown(code, d); render(); } return; }   // a phone taken off still has the copy that says it is on: only the server's answer opens a list that was refused
    if(d.acl && d.acl[uid]===true){ accessDenied="";
      /* v2.99: this phone IS on the list — if the list's own read was refused meanwhile (the record did not exist yet when it
         was asked for), ask again now; otherwise the list stays "locked" until the next launch */
      if(listDenied){ listDenied=false; subscribe(); }
      if(d.joinKey){ try{ localStorage.setItem("ml_jk_"+code, d.joinKey); }catch(e){} }
      accessKnown(code, d);
      if(keyOver(d.joinKey, Date.now()) && keyEnd(d.joinKey)) linkTidy(code);   // the link's days are over: the first phone here makes the database refuse it too
      if(me && (d.names||{})[uid]!==me) put(ref, { names:{[uid]:me} }, true).catch(()=>{});
      render(); return; }
    accessInfo=null; join(); };
  try{ off=listen(ref, got, err=>{ if(done) return; stop(); if(code!==listCode) return; if(isPermErr(err)) join(); }, { includeMetadataChanges:true }); }catch(e){ return; }
  setTimeout(()=>{ if(!done) stop(); }, 15000); }
/* every change from Settings › People: a busy line, then the result or a plain message */
function accessOff(id){ return has("deleteField") ? { acl:{[id]:gone()}, names:{[id]:gone()}, joinProof:{[id]:gone()} } : { acl:{[id]:false} }; }
/* everyone on the list: the names kept in it (four at most, the database's limit) and those of the other phones that can open it */
function people(){ const a = accessInfo || {}, out = (state.members||[]).slice(); Object.keys(a.names||{}).forEach(id=>{ const n = a.names[id]; if(n && (a.acl||{})[id]===true && !out.includes(n)) out.push(n); }); if(me && !out.includes(me)) out.push(me); return out; }
function addMember(n){ if(!n || state.members.includes(n) || state.members.length>=4) return false; state.members.push(n); return true; }
function closeLists(){ listsOpen=false; listOptsCode=null; listActOpen=false; }
function toPeople(){ if(!optOpen) gotoPage(2); setLook=false; optGo("Account"); optFolds.add("People"); _accessFor=""; accessCheck(); render(); const r = document.querySelector('[data-optfold="People"]'); if(r) r.scrollIntoView({ block:"center" }); }
/* the invite's page is done with: joined, or put away */
function inviteDone(I, nm){ const code = I.code; try{ localStorage.setItem("ml_jk_"+code, I.k); localStorage.setItem("ml_ki_"+code, I.k); }catch(e){}
  if(!me) onbSet(o=>{ o.fresh=1; }); me = nm; localStorage.setItem(LS.me, nm);
  _invite = null; _addMe = code; _accessFor = ""; accessDenied = ""; accessInfo = null; optOpen = false; view = "detail"; shopMode = false; rememberList(code);
  if(listCode===code){ _hold = false; localStorage.setItem(LS_LASTLIST, code); addrSet(); subscribe(); accessCheck(); render(); } else switchList(code);
  if(I.home) homeJoined(I);
  takePendingOutside(); takePendingRecipe(); }
/* v4.11: invited home: its other lists come too, and its week and recipes are the ones this phone shows. What was here before stays, and is offered on Recipes */
function homeJoined(I){ const u=myUid(); (I.more||[]).forEach(l=>{ put(ref("access", l.code), { acl:{[u]:true}, names:{[u]:me||""}, joinProof:{[u]:l.k} }, true).then(()=>{ try{ localStorage.setItem("ml_jk_"+l.code, l.k); }catch(e){} return read(ref("lists", l.code)); }).then(d=>{ rememberList(l.code, (d && d.name)||"Groceries"); render(); }).catch(e=>console.error(e)); });
  homeSet(I.code); view="plan"; planView="week"; render(); showToast("You’re in. This is the week you share now"); }
function inviteDrop(){ _invite = null; if(_hold){ location.href = location.pathname; return; } addrSet(); render(); }
function accessWrite(part, okMsg, then){ const ref=accessRef(); if(!ref || accessBusy && accessBusy.busy) return;
  accessBusy={ busy:true }; render();
  const t=new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")), 15000));
  Promise.race([Promise.resolve().then(()=>put(ref, part, true)), t]).then(()=>{
      if(part.joinKey){ try{ localStorage.setItem("ml_jk_"+listCode, part.joinKey); }catch(e){} }
      accessBusy=null; if(then) then(); if(okMsg) showToast(okMsg); _accessFor=""; accessCheck(); render(); })
    .catch(e=>{ accessBusy={ err: isPermErr(e) ? "Couldn't change that — the new database rules may not be published yet."
        : (e && e.message==="timeout") ? "No answer from the database — check the signal and try again." : "Couldn't change that — try again." }; render(); }); }
function accessLocked(){ return !!(accessDenied===listCode && listDenied && _auth && _auth.currentUser); }
function accessHTML(){
  if(accessLocked()) return `<div class="opthint" role="alert">${esc(t(ACCESS_LOCKED))}</div>`;
  const u=_auth && _auth.currentUser; if(!accessInfo || !u) return "";
  const a=accessInfo, my=u.uid, now=Date.now();
  const ppl=Object.keys(a.names||{}).filter(id=>(a.acl||{})[id]===true);
  const st = accessBusy && accessBusy.busy ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${t("Saving…")}</div>`
    : accessBusy && accessBusy.err ? `<div class="rpterr" role="alert">${esc(t(accessBusy.err))}</div>` : "";
  return `<div id="accessBox" class="optrow optnl" style="flex-direction:column;align-items:stretch;gap:6px">
    <div class="snapnote">${t("Phones that can open this list:")}</div>
    ${ppl.map(id=>{ const nm=(a.names||{})[id]||"Someone";
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span>${esc(nm==="Someone"&&!(a.names||{})[id]?t(nm):nm)}${id===my?` <span class="ucur">${t("you")}</span>`:""}</span>${id===my?"":`<button class="optaction" style="width:auto;margin:0;padding:4px 10px" data-access-rm="${esc(id)}" data-access-nm="${esc(nm)}">${t("Remove")}</button>`}</div>`; }).join("")}
    ${(a.openUntil||0)>now ? `<div class="snapnote">${tf("Until {d}, anyone with the list's code can still join (so the household's phones move over).", { d:esc(new Date(a.openUntil).toLocaleDateString(dateLoc())) })}</div><button class="optaction" id="accessClose" style="margin-top:2px">${t("Close now")}</button>`
      : `<div class="snapnote">${keyOver(a.joinKey, now) ? t("The invite link is off: nobody new can join.") : keyEnd(a.joinKey)===Infinity ? t("Only people with the current link can join.") : tf("The invite link works until {d}.", { d:esc(new Date(keyEnd(a.joinKey)).toLocaleString(dateLoc(), { weekday:"short", day:"numeric", month:"short", hour:"numeric", minute:"2-digit" })) })}</div>`}
    ${keyOver(a.joinKey, now) ? "" : `<button class="optaction" id="accessNewKey" style="margin-top:2px">${t("Turn the link off")}</button>`}
    ${st}</div>`; }
/* v2.39 (architecture review A1): a quiet sign-in. Each phone gets an anonymous Firebase account — no name, no email — so
   the server can tell one phone from another and, later, the list can know its people by account. Loaded on its own, after
   the list, so it never slows the start; until the owner turns on Anonymous sign-in in Firebase it fails quietly and
   everything works as before (authNote() says why, in Settings › Account › Your account). */
var _auth = null, _authErr = "";   // var: Settings reads them at any time
/* v2.50 App Check (architecture review S3): proves a request comes from this app, not a script holding the public web config.
   v2.52: ON, with Google's Fraud Defense (formerly reCAPTCHA Enterprise — the classic reCAPTCHA is no longer offered for new
   keys). APPCHECK_SITE_KEY is its site key — public, like the web config; the owner created it and
   registers it in Firebase › App Check). Switched on, Firestore and Auth attach its token by themselves and apiFetch sends
   it to the server (X-Firebase-AppCheck), which checks it when APP_CHECK is "log" or "require" (lib/guard.js). reCAPTCHA
   is Google's script, loaded from google.com only then — privacy.html says so. */
const APPCHECK_SITE_KEY = "6LcX4vwtAAAAACbmrxOgibD3Gv8wOrIrUc-icGU9";   // v2.52, Fraud Defense
var _appCheck = null, _appCheckMod = null;
/* v3.05: a preview gets no App Check (its project has none), so the AI functions refuse a preview — the server verifies the live project only. Intended. */
function appCheckKey(){ if(IS_PREVIEW) return ""; try{ if(navigator.webdriver) return String(window.__appCheckKey || ""); }catch(e){} return APPCHECK_SITE_KEY; }   // under automation only a test's own key: no suite ever loads Google's real script
/* v2.54: returns when App Check is in place (or at most 2.5 s, or at once without a key), so the database and sign-in are
   started AFTER it — v2.52 started them alongside, and the first requests of every launch went out unverified (seen in
   Firebase › App Check: 6 of 39 in an hour), which enforcement would have refused. */
function startAppCheck(app){ const key = appCheckKey(); if(!key || _appCheck) return Promise.resolve();
  const ready = import("/vendor/firebasejs/10.12.2/firebase-app-check.js").then(m => { _appCheckMod = m;
    _appCheck = m.initializeAppCheck(app, { provider: new m.ReCaptchaEnterpriseProvider(key), isTokenAutoRefreshEnabled: true });
    try{ if(typeof m.onTokenChanged==="function") m.onTokenChanged(_appCheck, ()=>{ acDiag.ok++; acDiag.code=""; }, e=>{ acDiag.fail++; acDiag.code=acCode(String((e&&e.code)||"error").slice(0,60)) || "error"; }); }catch(e){}   // v2.57: the database's own failures too
  })
  .catch(() => {});   // offline or blocked: the app works on; the server decides what an unchecked call gets
  return Promise.race([ready, new Promise(r => setTimeout(r, 10000))]); }   // v2.56: 10 s (was 2.5) — on a slow line reCAPTCHA took longer and 4% went unverified; the list shows from the phone's copy meanwhile   // offline or blocked: the app works on; the server decides what an unchecked call gets
/* v2.57: why the security check fails, shown in Settings › Help (Connection check) and sent as x-appcheck-err — a short code, never a token. var: boot-order rule */
var acDiag = { ok:0, fail:0, code:"", ms:0, at:0 };
function acCode(v){ return String(v||"").replace(/[^A-Za-z0-9\/_.: -]/g,"").slice(0,60); }
async function appCheckToken(){ if(!_appCheck || !_appCheckMod) return "";
  const t0 = Date.now(); let timedOut = false;
  try{ const r = await Promise.race([_appCheckMod.getToken(_appCheck, false), new Promise(res => setTimeout(() => { timedOut = true; res(null); }, 8000))]);   // v2.56: 8 s (was 3)
    if(r && r.token){ acDiag.ms = Date.now() - t0; acDiag.ok++; acDiag.at = Date.now(); acDiag.code = ""; return r.token; }
    acDiag.fail++; acDiag.code = acCode(timedOut ? "timeout" : "error"); return ""; }
  catch(e){ acDiag.fail++; acDiag.code = acCode((e && e.code) || (timedOut ? "timeout" : "error")) || "error"; return ""; } }
var _authM = null;   // v2.40 (sign-in by email): the auth module, kept for the email-link calls
function authStart(fbApp){ import("/vendor/firebasejs/10.12.2/firebase-auth.js").then(m=>{
    if(!m || typeof m.initializeAuth!=="function") return;   // the test stub has no auth
    const a = m.initializeAuth(fbApp, { persistence:[m.indexedDBLocalPersistence, m.browserLocalPersistence] });   // no popup/redirect helpers: nothing loads from other sites
    _auth = a; _authM = m;
    /* v2.40: opened from the sign-in email's link — finish signing in, then take the link out of the address bar */
    try{ if(typeof m.isSignInWithEmailLink==="function" && m.isSignInWithEmailLink(a, location.href)){ const url=location.href;
      try{ const u=new URL(url); ["apiKey","oobCode","mode","lang","continueUrl","signin"].forEach(k=>u.searchParams.delete(k)); history.replaceState(null,"",u.pathname+(u.search||"")+u.hash); }catch(e){}
      /* the phone's quiet account is read back from storage a moment after start: wait for it, so the link UPGRADES it
         instead of making a second account (authStateReady; a stub without it finishes at once) */
      Promise.resolve(typeof a.authStateReady==="function" ? a.authStateReady() : null).catch(()=>{}).then(()=>acctComplete(url)); } }catch(e){}
    m.onAuthStateChanged(a, u=>{ if(u){ _authErr=""; if(!u.isAnonymous) acctSync();
        if(listDenied) subscribe();   // v2.44: the first read may have run before the quiet sign-in finished
        accessCheck(); return; }
      if(navigator.onLine===false) return;
      m.signInAnonymously(a).catch(e=>{ _authErr = String((e && (e.code || e.message)) || "failed").slice(0,80); }); });
    window.addEventListener("online", ()=>{ if(_auth && !_auth.currentUser) m.signInAnonymously(_auth).catch(()=>{}); });
  }).catch(()=>{ _authErr="sdk"; }); }
/* v2.50: a call made in the first seconds after opening waits (up to 4 s) for the quiet sign-in, so it is not refused once the
   server requires a sign-in (API_AUTH=require) — offline or with sign-in failing, it goes without and the server decides */
async function apiToken(){ try{ let u = _auth && _auth.currentUser;
    for(let i=0; !u && _auth && i<20 && !_authErr && navigator.onLine!==false; i++){ await new Promise(r=>setTimeout(r, 200)); u = _auth && _auth.currentUser; }
    if(!u) return "";
    return await Promise.race([u.getIdToken(), new Promise(r=>setTimeout(()=>r(""), 3000))]) || ""; }catch(e){ return ""; } }
const API_ORIGIN = "https://grocery-app-2-sage.vercel.app";   // v2.49 S13: inside the iPhone/Android app the page is not on the website, so /api/… needs the full address
function apiUrl(u){ return (isNativeApp() && /^\/api\//.test(u)) ? API_ORIGIN + u : u; }
/* every call to the app's own server goes through here, so it carries the phone's sign-in when there is one */
async function apiFetch(url, opts){ const o = Object.assign({}, opts || {}); const [t, ac] = await Promise.all([apiToken(), appCheckToken()]);
  if(t) o.headers = Object.assign({}, o.headers || {}, { authorization:"Bearer " + t });
  if(ac) o.headers = Object.assign({}, o.headers || {}, { "x-firebase-appcheck": ac });
  else if(acDiag.code) o.headers = Object.assign({}, o.headers || {}, { "x-appcheck-err": acDiag.code });   // v2.57: a code, never a token
  return fetch(apiUrl(url), o); }
/* Settings › Help › Diagnostics › Web searches (O, 27 December 2026: "add search number done vs remaining on that free plan"): one line, asked of the search
   service each time Diagnostics is opened. Where the service doesn't say, this phone's own count of the searches it made, said as such. */
var webLeft = null;   // null | { busy } | { left, free } | { none:true }. var: render reads it at any time
function webCount(add){ let n=0; try{ n=Math.max(0, parseInt(localStorage.getItem("ml_webcount")||"0", 10)||0); if(add) localStorage.setItem("ml_webcount", String(n+=add)); }catch(e){} return n; }
function webLeftText(){ const w=webLeft, num=n=>Number(n).toLocaleString(dateLoc());
  if(!w || w.busy) return t("Checking…");
  if(w.none) return tf("{n} made on this phone (the app's own count)", { n:num(webCount()) });
  return w.left<=w.free ? tf("{a} used, {b} left of {c} free", { a:num(w.free-w.left), b:num(w.left), c:num(w.free) }) : tf("{b} left", { b:num(w.left) }); }
async function webLeftAsk(){ const me=webLeft={ busy:true }, ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(), 12000); let d=null;   // every wait ends
  try{ const r=await apiFetch("/api/recipe-search", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ left:true }), signal:ctl.signal }); if(r.ok) d=await r.json(); }catch(e){}
  clearTimeout(timer); if(webLeft!==me) return;
  webLeft = d && Number.isFinite(d.left) && d.left>=0 && d.free>0 ? { left:d.left, free:d.free } : { none:true };
  const e=app.querySelector("#optWebLeft"); if(e) e.textContent=webLeftText(); }
/* v2.57 item 2: Settings › Help › Diagnostics › Connection check — the security check's state and how long saves wait */
function connDiagHTML(){
  const ac = acDiag.code ? tf("Security check: not working ({code})", { code:esc(acDiag.code) })
    : acDiag.ok ? tf("Security check: working ({s} s)", { s:(acDiag.ms/1000).toFixed(1) })
    : t("Security check: not started");
  const sv = saveDiag.last ? "<br>" + tf("Last save took {a} s (longest {b} s)", { a:(saveDiag.last/1000).toFixed(1), b:(saveDiag.max/1000).toFixed(1) }) : "";
  return ac + sv; }
function authNote(){ if(_auth && _auth.currentUser) return "This phone is signed in quietly (an anonymous account — no name, no email).";
  if(/operation-not-allowed|admin-restricted/.test(_authErr)) return "This phone isn't signed in: Anonymous sign-in isn't turned on in Firebase yet.";
  if(!configured) return "";
  return _authErr ? `This phone isn't signed in yet (${_authErr}).` : "This phone isn't signed in yet."; }
/* v2.40 (sign-in by email): "Add your email" upgrades the phone's quiet account to an email account — the same account, so
   nothing on the phone changes — and the phone's lists are remembered in users/{uid} (codes and names only), so a new
   phone signed in with the same email gets them back. Lists are still opened by their code: the account only remembers
   which codes are yours. Every wait shows that it started and ends in a result or a plain message. */
var acct = null;   // { busy, step } | { sent:email } | { err } | { ok } — the Settings block's state. var: render reads it at any time
var _acctNote = "";   // why the account could not be saved (rules not yet published), shown under the block
function acctEmail(){ const u=_auth && _auth.currentUser; return (u && !u.isAnonymous && u.email) || ""; }
function acctErr(e){ const c=String((e && e.code) || "");
  return c==="auth/invalid-email" ? "That email doesn't look right."
    : c==="auth/too-many-requests" ? "Too many tries from this phone. Wait a few minutes and try again."
    : /unauthorized-continue-uri|unauthorized-domain/.test(c) ? "This web address isn't on Firebase's list of allowed sign-in addresses (Authentication › Settings › Authorized domains)."
    : /operation-not-allowed|admin-restricted/.test(c) ? "Sign-in by email isn't turned on in Firebase yet."
    : /invalid-action-code|expired-action-code/.test(c) ? "That link has expired or was already used. Send a new one."
    : (navigator.onLine===false || c==="auth/network-request-failed") ? "No connection. Try again when you're online."
    : c==="auth/weak-password" ? "Use at least 6 characters (6 digits is fine)."
    : /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? "That password doesn't match this email. Try again, or reset it below."
    : c==="auth/user-disabled" ? "This account has been switched off."
    : c==="timeout" ? "That took too long. Try again."
    : "Couldn't do that. Try again."; }
function acctWait(p){ return Promise.race([p, new Promise((_,rej)=>setTimeout(()=>rej({ code:"timeout" }), 20000))]); }   // every wait ends
/* v2.41 (the household: "it is not common to have to copy the link"): an email and a password, all inside the app. A web app
   on iPhone cannot be opened by a link, so the email link landed in Safari and had to be copied back; a password needs no
   link at all. Firebase asks for at least 6 characters — a 4-digit code (10,000 guesses) would guard every list too weakly.
   A new email UPGRADES the phone's quiet account (the same account); an email that already has one signs in to it. The
   email link stays as the other way in, and is what an App Store app would open directly (Do later). */
function acctPassword(email, pw){ email=String(email||"").trim(); pw=String(pw||"");
  if(!_authM || !_auth || typeof _authM.signInWithEmailAndPassword!=="function"){ acct={ err:"Sign-in isn't ready on this phone yet. Try again in a moment.", email }; render(); return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ acct={ err:"That email doesn't look right.", email }; render(); return; }
  if(pw.length < 6){ acct={ err:"Use at least 6 characters (6 digits is fine).", email }; render(); return; }
  acct={ busy:true, step:"Signing in…", email }; render();
  (async()=>{ try{ const u=_auth.currentUser;
      if(u && u.isAnonymous && typeof _authM.linkWithCredential==="function"){
        try{ await acctWait(_authM.linkWithCredential(u, _authM.EmailAuthProvider.credential(email, pw))); }
        catch(e){ if(!/email-already-in-use|credential-already-in-use/.test(String(e && e.code))) throw e;
          await acctWait(_authM.signInWithEmailAndPassword(_auth, email, pw)); } }   // this email already has an account (another phone): sign in to it
      else await acctWait(_authM.signInWithEmailAndPassword(_auth, email, pw));
      acct={ ok:true }; _acctSyncedUid=""; acctSync(); render(); }
    catch(e){ acct={ err:acctErr(e), email, forgot:/invalid-credential|wrong-password|user-not-found|invalid-login/.test(String(e && e.code)) }; render(); } })(); }
/* v2.43 (the household's item a): an account made from the email link has no password; set one (or change it) here */
function acctSetPassword(pw){ pw=String(pw||""); const u=_auth && _auth.currentUser;
  if(!u || u.isAnonymous || !_authM || typeof _authM.updatePassword!=="function"){ acct={ err:"Sign in first." }; render(); return; }
  if(pw.length < 6){ acct={ err:"Use at least 6 characters (6 digits is fine)." }; render(); return; }
  acct={ busy:true, step:"Saving the password…" }; render();
  acctWait(_authM.updatePassword(u, pw))
    .then(()=>{ acct={ pwSet:true }; render(); })
    .catch(e=>{ acct={ err: /requires-recent-login/.test(String(e && e.code)) ? "For safety, Firebase wants a fresh sign-in first: sign out, sign in again (email link or password), then save the password."
      : acctErr(e) }; render(); }); }
function acctForgot(email){ email=String(email||"").trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ acct={ err:"Type your email above first.", email }; render(); return; }
  if(!_authM || !_auth || typeof _authM.sendPasswordResetEmail!=="function") return;
  acct={ busy:true, step:"Sending a reset email…", email }; render();
  acctWait(_authM.sendPasswordResetEmail(_auth, email))
    .then(()=>{ acct={ email, reset:true }; render(); })
    .catch(e=>{ acct={ err:acctErr(e), email }; render(); }); }
function acctSend(email){ email=String(email||"").trim(); if(!_authM || !_auth || typeof _authM.sendSignInLinkToEmail!=="function"){ acct={ err:"Sign-in isn't ready on this phone yet. Try again in a moment." }; render(); return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ acct={ err:"That email doesn't look right." }; render(); return; }
  acct={ busy:true, step:"Sending the sign-in link…" }; render();
  acctWait(_authM.sendSignInLinkToEmail(_auth, email, { url: location.origin + "/?signin=1", handleCodeInApp:true }))
    .then(()=>{ try{ localStorage.setItem("ml_signinemail", email); }catch(e){} acct={ sent:email }; render(); })
    .catch(e=>{ acct={ err:acctErr(e) }; render(); }); }
async function acctComplete(url){ if(!_authM || !_auth) return;
  const sent=(acct && acct.sent) || "";   // kept through the wait and any error, so the paste box stays
  let email=""; try{ email=localStorage.getItem("ml_signinemail")||""; }catch(e){}
  if(!email && sent) email=sent;
  if(!email) email=(prompt(t("Which email did you send the link to?"))||"").trim();   // the link was opened where the email was not typed (on iPhone: Safari, not the Home Screen app)
  if(!email){ acct={ sent, err:"Type the email the link was sent to, then paste the link again." }; render(); return; }
  acct={ busy:true, step:"Signing in…" }; render();
  try{ const u=_auth.currentUser;
    if(u && u.isAnonymous && typeof _authM.linkWithCredential==="function"){
      try{ await acctWait(_authM.linkWithCredential(u, _authM.EmailAuthProvider.credentialWithLink(email, url))); }
      catch(e){ if(!/credential-already-in-use|email-already-in-use|provider-already-linked/.test(String(e && e.code))) throw e;
        await acctWait(_authM.signInWithEmailLink(_auth, email, url)); } }   // this email already has an account (another phone): sign in to it; this phone's lists are added to it below
    else await acctWait(_authM.signInWithEmailLink(_auth, email, url));
    try{ localStorage.removeItem("ml_signinemail"); }catch(e){}
    acct={ ok:true }; _acctSyncedUid=""; acctSync(); render(); }
  catch(e){ acct={ sent, err:acctErr(e) }; render(); } }
function acctSignOut(){ if(!_authM || !_auth) return; if(!confirm(t("Sign out on this phone? Its lists stay on it; your account keeps them too."))) return;
  _authM.signOut(_auth).catch(()=>{}).then(()=>{ acct=null; _acctSyncedUid=""; render(); }); }   // onAuthStateChanged then signs the phone in quietly again
/* v2.46 (the household's item A; an App Store rule, S16): the account can be deleted from inside the app. v3.18: for every
   account (the quiet anonymous one too), one button in Settings › Account › Leave or erase. In order, each failure collected and the rest
   carrying on: the OPEN list loses this person (emptied when they are its only member); this account comes off every list
   this phone knows — its access entry set to false and its name cleared (deleteField is not available through js/store.js, so
   the record keeps the uid with false, which grants nothing); an email account's users/{uid} record is deleted (overwritten
   empty if that is refused); then Firebase deletes the sign-in. Only once that worked does the phone forget everything.
   Not done: other lists' members (only the open list is in state) and shared shelf prices (the app keeps no record of its keys). */
async function acctDelete(){ const u=_auth && _auth.currentUser;
  if(!u || !_authM || typeof _authM.deleteUser!=="function") return;
  if(!confirm(t("Delete your account? Your name comes off every list on this phone, a list only you are on is emptied, your sign-in and saved settings on the server are deleted, and this phone forgets everything. Lists shared with others stay for them."))) return;
  if(!confirm(t("Sure? This cannot be undone."))) return;
  /* v3.18: an email sign-in older than a few minutes would be refused at the LAST step (deleteUser) after the lists were already
     changed — so ask for the fresh sign-in first, before anything is touched */
  if(!u.isAnonymous){ const at=Date.parse((u.metadata && u.metadata.lastSignInTime) || "") || 0;
    if(at && Date.now() - at > 4*60*1000){   /* unknown time: deleteUser itself says so (requires-recent-login, step d) */ acct={ del:true, err:t("For safety, Firebase wants a fresh sign-in first: sign out, sign in again, then delete the account.") }; render(); return; } }
  const step=s=>{ acct={ busy:true, del:true, step:t(s) }; render(); };
  const fails=[];
  step("Deleting your account…");
  try{ const mem=state.members||[], others=mem.filter(m=>m!==me);
    if(me && mem.length && !others.length) emptyListNow(true);   // emptied only when this person is its ONLY member (never a list with no members recorded)
    else if(me && mem.includes(me)){ state.members=others; shoppingClear(); await saveSoon(2500); } }catch(e){ fails.push("list"); }
  step("Deleting your account… taking back your likes");
  try{ await acctWait(socWipe()); }catch(e){ fails.push("likes"); }
  try{ for(const s of sharesMine()) await acctWait(del(ref("shares", s.id))); for(const id of occMine()) await acctWait(del(ref("shares", id))); }catch(e){ fails.push("shares"); }   // v4.11
  step("Deleting your account… taking your name off your lists");
  for(const l of getLists()){ try{ await acctWait(put(ref("access",l.code), { acl:{[u.uid]:false}, names:{[u.uid]:""} }, true)); }catch(e){ fails.push("access"); } }
  if(!u.isAnonymous){ step("Deleting your account… deleting its saved settings");
    try{ await acctWait(del(ref("users",u.uid))); }
    catch(e){ try{ await acctWait(put(ref("users",u.uid), { lists:{}, gone:{}, updated:Date.now() })); }catch(e2){ fails.push("users"); } } }
  step("Deleting your account… deleting your sign-in");
  try{ await acctWait(_authM.deleteUser(u)); }
  catch(e){ acct={ del:true, err: /requires-recent-login/.test(String(e && e.code)) ? t("For safety, Firebase wants a fresh sign-in first: sign out, sign in again, then delete the account.") : t("Your account could not be deleted right now. Check your connection and try again.") }; render(); return; }
  acct={ deleted:true }; _acctSyncedUid=""; _accessFor="";
  await forgetPhoneNow(); }
var _acctSyncedUid = "";
function acctRef(){ const u=_auth && _auth.currentUser; return (u && !u.isAnonymous && db) ? ref("users", u.uid) : null; }
/* merge both ways: lists the account has and this phone does not are added here; lists this phone has are added to the
   account. A list left on purpose (Leave this list) is marked gone with its time, so it does not come back. */
function acctSync(){ const ref=acctRef(); if(!ref) return; const uid=_auth.currentUser.uid; if(_acctSyncedUid===uid) return; _acctSyncedUid=uid;
  let off=null, done=false;
  const finish=(data)=>{ if(done) return; done=true; try{ if(off) off(); }catch(e){}
    const have=(data && data.lists) || {}, gone=(data && data.gone) || {}; let added=0;
    for(const [code, v] of Object.entries(have)){ if(!/^[A-Za-z0-9_-]{1,64}$/.test(code)) continue;
      if(gone[code] && gone[code] >= ((v && v.ts) || 0)) continue;
      { const lg=goneGet()[code]; if(lg && lg >= ((v && v.ts) || 0)) continue; }   // v2.56 item 6: removed on this phone
      if(!getLists().some(x=>x.code===code)){ _acctQuiet=true; try{ rememberList(code, String((v && v.name) || "Groceries").slice(0,60)); }finally{ _acctQuiet=false; } added++; } }
    const push={}; for(const l of getLists()) if(!have[l.code]) push[l.code]={ name:String(l.name||"").slice(0,60), ts:Date.now() };
    if(Object.keys(push).length) acctWrite({ lists:push });
    if(added){ showToast(added===1 ? "1 list came back from your account" : `${added} lists came back from your account`); render(); }
    prefsFromAccount(data, uid); };
  try{ off=listen(ref, s=>finish(s && s.exists && s.exists() ? s.data() : null), err=>{ done=true; acctDenied(err); }); }catch(e){ acctDenied(e); }
  setTimeout(()=>{ if(!done){ done=true; try{ if(off) off(); }catch(e){} } }, 15000); }
var _acctQuiet = false;   // true while lists come back FROM the account, so they are not written straight back
function acctWrite(part){ const ref=acctRef(); if(!ref) return; part.updated=Date.now();
  Promise.resolve().then(()=>put(ref, part, true)).then(()=>{ _acctNote=""; }).catch(acctDenied); }
/* v2.71 settings remembered by the account. Signed in with an email (never anonymous), the phone keeps a copy of its
   settings in users/{uid}.prefs = { at, json } (json: the keys as one string): the look (lookKeys, v2.26) plus PREF_KEYS — never list data. Written 4 s
   after a change (prefsSchedule, armed by every render; never during boot, never before acctSync has read the record, and
   only when the snapshot differs from the last one sent or read). Read back in acctSync: a fresh phone (_prefsFresh) takes
   them silently and reloads once; any other phone is offered them on the Shop page when they are newer than ml_prefsseen.
   Two phones: the newest settings win only when the person accepts the card — a phone never overwrites its own look
   unasked, and its next change is what the account then keeps. A fresh phone takes them silently. */
/* v4.11 (O's pick, "It follows you": Settings › Account › Your setup says it): the choices of Shopping and Planning go with the account too. "Say when I'm shopping" is out (O: "from a privacy
   perspective, probably better"): it and Share my prices are off on each phone until turned on there. The store, the cards, New versions first and First-time questions stay on the phone. */
const PREF_KEYS = ["ml_lang","ml_units","ml_numdef","ml_smart","ml_siriSmart","ml_wakelock","ml_optcoll","ml_sorts","ml_sound","ml_useloc","ml_histgroup",   // the last four were in lookKeys, and are no part of a style now
  "ml_fly","ml_addside","ml_addorder","ml_addorder2","ml_addorder3","ml_talkrec","ml_regnow","ml_predict","ml_rcptask","ml_cardask","ml_mealslots","ml_stepamt","ml_cookfor","ml_fillrules","ml_soc","ml_recby","ml_ingsort"];
var _prefsSig = null, _prefsUid = "", _prefsT = null, _prefsOffer = null;   // var: render reads them at any time
function prefsKeys(){ const out = lookKeys();
  for(const k of PREF_KEYS){ let v = null; try{ v = localStorage.getItem(k); }catch(e){} if(v !== null) out[k] = String(v); }
  let n = Object.values(out).reduce((a, v) => a + v.length, 0);
  for(const k of Object.keys(out).sort((a, b) => out[b].length - out[a].length)){ if(n <= 30000) break; n -= out[k].length; delete out[k]; }   // the largest go first
  return out; }
function prefsSig(o){ const s = {}; for(const k of Object.keys(o || {}).sort()) s[k] = o[k]; return JSON.stringify(s); }
function prefsSeen(){ try{ return +localStorage.getItem("ml_prefsseen") || 0; }catch(e){ return 0; } }
function prefsSeenSet(at){ try{ localStorage.setItem("ml_prefsseen", String(at)); }catch(e){} }
function prefsSchedule(){ if(_prefsT) clearTimeout(_prefsT);
  _prefsT = setTimeout(()=>{ _prefsT = null;
    if(!_booted || !acctEmail() || _prefsSig === null) return;   // not during boot; signed out or anonymous: nothing is written
    const u = _auth && _auth.currentUser; if(!u || u.uid !== _prefsUid) return;   // only after acctSync has read THIS account
    const keys = prefsKeys(), sig = prefsSig(keys); if(sig === _prefsSig) return;
    const at = Date.now(); _prefsSig = sig; prefsSeenSet(at); acctWrite({ prefs:{ at, json: JSON.stringify(keys) } }); if(optOpen && /^(Account|Your setup)$/.test(optPg)) softRender(); }, 4000); }   // one string, not a map: acctWrite merges, and a merged map would keep keys this phone has since reset
function prefsApply(keys){ const look = {}; ownKeep();   // v3.74: this phone's own look is not lost to the account's
 
  for(const [k, v] of Object.entries(keys || {})){ if(typeof k !== "string" || k.indexOf("ml_") !== 0) continue;
    if(PREF_KEYS.includes(k)){ try{ localStorage.setItem(k, String(v)); }catch(e){} }
    else if(!APP_EXCLUDE.test(k)) look[k] = String(v); }
  applyStoredAppearance(look); }   // reloads
function prefsFromAccount(data, uid){ _prefsUid = uid; _prefsOffer = null;
  const P = data && data.prefs, at = (P && +P.at) || 0;
  let keys = null; try{ const o = P && typeof P.json === "string" ? JSON.parse(P.json) : null; if(o && typeof o === "object" && !Array.isArray(o)) keys = o; }catch(e){}
  if(!keys){ _prefsSig = ""; prefsSchedule(); return; }   // the account has none yet: this phone's are sent
  _prefsSig = prefsSig(prefsKeys());   // from now on only a real change is sent
  if(at <= prefsSeen()){ if(PREF_KEYS.some(k=>!(k in keys) && localStorage.getItem(k)!==null)){ _prefsSig = ""; prefsSchedule(); } return; }   // v4.11: what the account did not keep before
  if(prefsSig(keys) === _prefsSig){ prefsSeenSet(at); return; }   // this phone already has them
  /* a fresh phone: apply silently and reload ONCE. ml_prefsseen is set first and a session flag guards the reload, so it
     cannot loop (after the reload at <= ml_prefsseen, and ml_theme exists so the phone is no longer fresh). */
  let reloaded = false; try{ reloaded = sessionStorage.getItem("ml_prefsreload") === "1"; }catch(e){}
  if(_prefsFresh && !reloaded){ _prefsFresh = false; prefsSeenSet(at); try{ sessionStorage.setItem("ml_prefsreload", "1"); }catch(e){} prefsApply(keys); return; }
  _prefsOffer = { at, keys }; render(); }
function prefsCardHTML(){ const P = _prefsOffer; if(!P || P.at <= prefsSeen() || !acctEmail()) return "";
  const when = new Date(+P.at).toLocaleDateString(dateLoc(), { day:"numeric", month:"short" });
  return `<div class="installcard lookcard" id="prefsCard" role="note">
    <div class="ic-t">${t("Your settings from your account")}</div>
    <div class="ic-b">${tf("Saved on {x}: look, language and preferences. Use them on this phone?", { x:esc(when) })}</div>
    <div class="ic-btns"><button class="newlist" id="prefsUse">${t("Use them")}</button><button class="optaction" id="prefsNo">${t("Not now")}</button></div>
  </div>`; }
function acctDenied(e){ if(/permission/i.test(String((e && (e.code||e.message)) || ""))) { _acctNote="Your lists can't be saved to your account yet: the app's owner still has to publish the new database rules."; render(); } }
/* v4.11: is this phone's setup in the account? "no": no email; "wait": not read yet, or changed a moment ago; "bad": the database refuses it */
function setupState(){ return !acctEmail() ? "no" : _acctNote ? "bad" : _prefsSig===null || !_auth || !_auth.currentUser || _prefsUid!==_auth.currentUser.uid || (_prefsSig!==prefsSig(prefsKeys()) && !_prefsOffer) ? "wait" : "ok"; }
function setupHTML(){ if(!configured) return ""; const s = setupState(), go = (pg, v)=>`<button class="optgo" data-optgo="${pg}"><span class="optsname">${t(pg)}</span><span class="optval">${v}</span><span class="optcaret" aria-hidden="true"></span></button>`;
  const say = { ok:["Saved to your account", "Kept as you change things. Sign in on another phone and it’s there."], wait:["Saving to your account…", "Kept as you change things. Sign in on another phone and it’s there."], bad:["Not saved to your account yet", _acctNote], no:["On this phone only", "Add your email to keep your setup and find it on another phone."] }[s];
  const cur = myStyleGet(), S = stylesGet(), st = lookOwn() ? null : styleFind(cur.id) || styleFind(S.def), look = lookOwn() ? t("Your own") : st ? (st.id===S.def ? "★ " : "")+esc(st.name) : "";
  return `<div class="acctbox setupbox ${s}" id="setupBox"${s==="wait" ? ' role="status"' : ""}>${s==="ok" ? `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><path d="M7.500 12.500l3 3 6-6.500"/></svg>` : ""}<div><div class="accthd">${t(say[0])}</div><div class="acctline">${esc(t(say[1]))}</div>${s==="no" ? `<button class="newlist" data-optgo="Your account" id="setupMail">${t("Add your email")}</button>` : ""}</div></div>
    <div class="optsub">${t("What it keeps")}</div>${go("Look", look)}${go("Shopping", t("Sort, behaviour, adding"))}${go("Planning", t("Meal slots, amounts"))}<div class="optrow"><span class="optlabel">${t("Language")}</span><span class="optctrl optval">${(LANGS.find(l=>l.code===appLang)||{}).name||""}</span></div>
    <i class="optgap"></i><div class="acctbox setupbox"><div><div class="accthd">${t("Up to you on each phone")}</div><div class="acctline">${t("Say when I’m shopping and Share my prices stay off until you turn them on.")}</div></div></div>
    <i class="optgap"></i><div class="acctbox setupbox"><div><div class="accthd">${t("Stays on this phone")}</div><div class="acctline">${t("Your store, your cards, New versions first and First-time questions.")}</div></div></div>`; }
function acctHTML(){ if(!configured) return "";
  const em=acctEmail(), a=acct||{};
  const status = a.del ? "" : a.busy ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${esc(t(a.step||"Working…"))}</div>`
    : a.err ? `<div class="rpterr" role="alert">${esc(t(a.err))}</div>` : "";
  if(em) return `<div class="acctbox" id="acctBox"><div class="accthd">${t("Your account")}</div>
    <div class="acctline">${tf("Signed in as <b>{e}</b>. Your lists are saved to your account: sign in with this email on another phone to get them back.", { e:esc(em) })}</div>
    ${a.ok ? `<div class="acctline" role="status">${t("Signed in. This phone's lists are now saved to your account.")}</div>` : ""}
    ${_acctNote ? `<div class="acctline acctwarn">${esc(t(_acctNote))}</div>` : ""}
    ${a.pwSet ? `<div class="acctline" role="status">${t("Password saved. Sign in with it on any phone.")}</div>` : ""}
    <div class="acctline" style="margin-top:8px">${t("Set a password, or change it, so another phone can sign in without an email link:")}</div>
    <input id="acctNewPw" class="cefield acctfield" type="password" autocomplete="new-password" placeholder="${t("New password — at least 6 characters")}" />
    <button class="optaction" id="acctSetPw" style="margin-top:8px" ${a.busy?"disabled":""}>${t("Save password")}</button>
    ${status}
    <button class="optaction" id="acctOut" style="margin-top:8px">${t("Sign out on this phone")}</button></div>`;
  return `<div class="acctbox" id="acctBox"><div class="accthd">${t("Your account")}</div>
    <div class="acctline">${esc(t(authNote()))}</div>
    <div class="acctline">${t("Add your email and a password so a new phone gets your lists back: sign in there with the same two.")}</div>
    <input id="acctEmail" class="cefield acctfield" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="${esc(a.email||a.sent||"")}" />
    <input id="acctPw" class="cefield acctfield" type="password" autocomplete="current-password" placeholder="${t("Password — at least 6 characters")}" />
    <button class="newlist" id="acctGo" style="margin-top:8px" ${a.busy?"disabled":""}>${t("Continue")}</button>
    ${a.sent ? "" : status}
    ${a.deleted ? `<div class="acctline" role="status">${t("Your account is deleted. This phone carries on quietly signed in, with its lists.")}</div>` : ""}
    ${a.reset ? `<div class="acctline" role="status">${tf("If <b>{e}</b> has an account, an email to set a new password is on its way. It opens in your browser; set the password there, then sign in here.", { e:esc(a.email) })}</div>` : ""}
    ${a.forgot ? `<button class="acctlink" id="acctForgot">${t("Forgot your password?")}</button>` : ""}
    <button class="acctlink" id="acctSend" ${a.busy?"disabled":""}>${t("Or email me a sign-in link instead")}</button>
    ${a.sent ? `<div class="acctline" role="status">${tf("Link sent to <b>{e}</b>. Open it on this phone. On iPhone, if it opens in Safari instead of the app, copy the link and paste it here:", { e:esc(a.sent) })}</div>
    <div class="acctrow"><input id="acctPaste" class="cefield" inputmode="url" autocomplete="off" placeholder="${t("Paste the link from the email")}" /><button class="optaction" id="acctUse" style="margin-top:0">${t("Sign in")}</button></div>` : ""}
    ${a.sent ? status : ""}</div>`; }
try {
  if(firebaseConfig.apiKey !== "REPLACE_ME"){
    const app = initializeApp(firebaseConfig);
    /* v2.54: App Check first, then the database and sign-in (see startAppCheck). Until then the app runs on its local copy:
       a change made meanwhile is kept, stamped, and merged in by the first snapshot (v2.51). */
    configured = true;   // the screens ask this at once; save() waits for listRef, which subscribe() sets
    _dbApp = app;
    startAppCheck(app).then(() => { try { dbStart(); authStart(app); } catch(e){ console.error(e); } });
  }
} catch(e){ console.error(e); }
function dbStart(){
      winClaim();
      /* v2.59: ONE tab manager that owns its own writes. With the multi-tab manager only the "primary" copy of the app sends,
         and the others queue; on an iPhone a copy that iOS froze in the background can hold that role, and saves waited for
         it (the household's Connection check showed one waiting 54 minutes). A home-screen app has one window, so it takes
         ownership. v3.73: a second window of the app takes it over, and this one steps aside (see winCheck). */
      const tm = typeof FS.persistentSingleTabManager === "function" ? FS.persistentSingleTabManager({ forceOwnership:true }) : FS.persistentMultipleTabManager();
      /* v3.73: stopped three times in ten minutes — the copy kept on the phone may be what stops it, so it goes on without it */
      const plain = _dbTries.length > 2 && typeof FS.memoryLocalCache === "function";
      try { db = FS.initializeFirestore(_dbApp, { localCache: plain ? FS.memoryLocalCache() : FS.persistentLocalCache({ tabManager: tm }) }); }
      catch(e){ db = FS.getFirestore(_dbApp); }   // fallback if persistence unavailable
      storeInit(FS, db);
      subscribe(); }
/* v3.73 (two crash reports from an iPhone's Shop page): Firestore's client stops for good on an error it does not expect, and until
   the app was closed and opened again nothing more was saved or received. Two parts.
   1. ONE window at a time. Two windows of the app in one browser both own the offline copy (forceOwnership, above): the second
      sends the first one's waiting change, the first then finds it gone and stops. So the newest window signs ml_dbwin; one that
      sees another name there lets its client go, and takes the list back when it is looked at again. Two windows on screen side
      by side: the older says so, with a button.
   2. A client that has stopped, whatever the cause, is replaced by a new one (at most 5 times in ten minutes; then the header
      says "Not saved yet"). A change to the plan or the list's settings that it refused is carried over (unsentFields). */
function winClaim(){ try{ localStorage.setItem("ml_dbwin", _winId); }catch(e){} }
function winMine(){ try{ const w = localStorage.getItem("ml_dbwin"); return !w || w === _winId; }catch(e){ return true; } }
function winCheck(){ if(!_dbApp || (!db && !_aside)) return;
  if(!_aside && !winMine()){ unsentKeep(); _aside = true; dbStop(); }
  asideNote(); }
function winBack(){ if(!_aside) return; _aside = false; asideNote(); try{ dbStart(); }catch(e){ console.error(e); } }
function asideNote(){ let n = document.getElementById("asideNote");
  if(!_aside || document.hidden){ if(n) n.remove(); return; }
  if(n) return;
  n = document.createElement("div"); n.id = "asideNote"; n.className = "asidenote"; n.setAttribute("role", "alertdialog"); n.setAttribute("aria-labelledby", "asideT");
  n.innerHTML = `<div class="installcard"><div class="ic-t" id="asideT">${t("Market List is open in another window")}</div><div class="ic-b">${t("Only one window at a time saves to your list.")}</div><div class="ic-btns"><button class="newlist" id="asideUse">${t("Use this one")}</button></div></div>`;
  document.body.appendChild(n); n.querySelector("#asideUse").onclick = winBack; }
function dbStop(){ storeStop(); db = null; listRef = null; }
/* what the server does not have yet of the list's other fields; only worth keeping once the server's copy is known */
function unsentKeep(){ if(_srvBase && _srvBase.code === listCode){ const f = unsentFields(JSON.parse(_srvBase.json), listDoc(state), _unsent && _unsent.code === listCode ? _unsent.f : null); if(f) _unsent = { code:listCode, f }; } }
function dbRecover(){ if(_dbWait || _aside || !_dbApp) return;
  const now = Date.now(); _dbTries = _dbTries.filter(x => now - x < 600000);
  if(_dbTries.length >= 5){ if(!_dbDown){ _dbDown = true; softRender(); } return; }
  _dbTries.push(now); if(_dbDown){ _dbDown = false; softRender(); }   // tried again later: the header stops saying it
  _dbWait = setTimeout(() => { _dbWait = 0; dbStop(); if(!winMine()){ _aside = true; if(document.hidden) return; }
    _aside = false; try{ dbStart(); }catch(e){ console.error(e); } }, _dbTries.length > 1 ? 1500 : 60); }
function dbSuspect(e){ if(db && isAssertion(e) && !storeAlive()) dbRecover(); }
if(typeof window !== "undefined"){
  window.addEventListener("unhandledrejection", e => dbSuspect(e && e.reason));
  window.addEventListener("error", e => dbSuspect(e && (e.error || e.message)));
  window.addEventListener("storage", e => { if(e.key === "ml_dbwin") winCheck(); });
  document.addEventListener("visibilitychange", () => { if(document.hidden){ asideNote(); return; } winCheck(); winBack(); });
  /* a page the browser put away whole and brought back: its client shut itself down as the page left */
  window.addEventListener("pageshow", e => { if(e.persisted && db && !_aside){ unsentKeep(); dbStop(); try{ dbStart(); }catch(x){ console.error(x); } } }); }
/* v3.20 staged releases (sw.js header): the tester phone gets a new version at once, the others a day later.
   ml_tester is a preference — in APP_EXCLUDE_BOOT and APP_EXCLUDE. The worker is reached here, beside its registration
   (platform.js does not wrap it). swMsg resolves to the reply, or null with no worker, on a timeout or an error. */
function testerOn(){ try{ return localStorage.getItem("ml_tester")==="1"; }catch(e){ return false; } }
function swMsg(msg, ms=2000){ return new Promise(res=>{ try{
  const sw = navigator.serviceWorker && navigator.serviceWorker.controller; if(!sw) return res(null);
  const ch = new MessageChannel(); const to = setTimeout(()=>res(null), ms);
  ch.port1.onmessage = e=>{ clearTimeout(to); res(e.data || null); };
  sw.postMessage(msg, [ch.port2]); }catch(e){ res(null); } }); }
var _swStat = null, _swStatAt = 0, _swGetBusy = false;   // var: optionsBody reads them
function swStatusMaybe(){ if(Date.now() - _swStatAt < 60000) return; _swStatAt = Date.now();   // asked once when Settings opens, never in a loop
  swMsg({ t:"status" }).then(r=>{ const was = JSON.stringify(_swStat); _swStat = r; if(JSON.stringify(r) !== was) render(); }); }
function swPendHTML(){ const p = _swStat && _swStat.pend; if(!p || !p.ver) return "";
  const left = (+p.since||0) + (+_swStat.holdMs||86400000) - Date.now(), n = Math.max(1, Math.ceil(left/3600000));
  const when = left > 12*3600000 ? t("tomorrow") : tf("in {n} h", { n });
  return `<div class="hint" role="status" style="text-align:left;margin:8px 0 0">${/* not .opthint: infoBubbles would fold it behind the tester row's (i) */""}${tf("Version {v} is waiting — it arrives {when}.", { v:esc(p.ver), when })}</div><button class="optaction" id="optSwGet" style="margin-top:6px" ${_swGetBusy?"disabled":""}>${_swGetBusy ? `<span class="spin" aria-hidden="true"></span><span role="status">${t("Updating…")}</span>` : t("Get it now")}</button>`; }
/* v2.15: the service worker (sw.js) keeps the app, its fonts, its icons and the Firebase SDK on the phone, so it
   opens with no signal once iOS has closed it. Not under test automation unless a suite asks for it (ml_swtest):
   Playwright 1.56 cannot stub a worker's own requests, so a worker there would load the real Firebase SDK. */
try{ if("serviceWorker" in navigator && !isNativeApp() && (!navigator.webdriver || localStorage.getItem("ml_swtest")==="1")){
  const regSW=()=>{ navigator.serviceWorker.register("/sw.js").catch(()=>{}); };
  navigator.serviceWorker.ready.then(()=>swMsg({ t:"cfg", tester:testerOn() })).catch(()=>{});   // v3.20 staged releases
  if(document.readyState==="complete") regSW(); else window.addEventListener("load", regSW); } }catch(e){}
/* v2.15: ask the browser to keep this app's data. Safari can clear a website's stored data after weeks without
   use; installed home-screen apps are exempt, and this asks for the same treatment where it is offered. */
try{ if(navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(p=>{ if(!p && navigator.storage.persist) return navigator.storage.persist(); }).catch(()=>{}); }catch(e){}
/* v2.15: one backup of the list a day, the last 7, on this phone (Settings › Other). Taken a few seconds after
   start-up, so the household's newest copy has arrived, and whenever the app goes to the background. */
setTimeout(()=>{ maybeSnapshot(); maybeServerBackup(); }, 5000);
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="hidden"){ maybeSnapshot(); maybeServerBackup(); } });
if(typeof window!=="undefined"){
  window.addEventListener("online",  ()=>{ netOnline=true;  render(); });
  window.addEventListener("offline", ()=>{ netOnline=false; render(); });
  if(window.visualViewport){
    const vv=window.visualViewport;
    // v1.36 item 3: the keyboard's height is innerHeight - vv.height. The old formula also subtracted
    // vv.offsetTop (how far iOS has scrolled the visual viewport), which UNDER-reported the keyboard
    // exactly when iOS had scrolled — so the sheet never got lifted far enough and its top stayed off-screen.
    const onVV=()=>{ kbOffset = kbActive ? Math.max(0, window.innerHeight - vv.height) : 0; applyKb(); };
    vv.addEventListener("resize", onVV); vv.addEventListener("scroll", onVV);
    document.addEventListener("focusin", e=>{ const t=e.target; if(t && (t.tagName==="TEXTAREA" || t.tagName==="INPUT")){ kbActive=true; onVV();
      // v1.38: iOS settles the keyboard/viewport over a few frames — re-pin across that window so the
      // sheet lands correctly however long the animation takes (a single scrollTo was too weak).
      [60,160,320,500].forEach(ms=>setTimeout(onVV, ms)); } });
    document.addEventListener("focusout", (e)=>{ kbActive=false; kbOffset=0; applyKb();
      /* v1.47: the accessory bar's ✓ blurs the field instead of firing Enter, so the sheet used to sit
         there with no keyboard — a stub of the focus area stuck to the bottom of the screen. Treat it
         as the same "done" gesture the return key is. Deferred a frame because focus moving BETWEEN
         controls inside the sheet (the name field, a chip) also fires focusout, and only a blur that
         lands outside the sheet means the user is finished. */
      if(!addOpen) return;
      /* v1.50: not while the open is still staging, and not before the sheet has ever had focus —
         see `_addFocused`. Otherwise the blur caused by hiding the floating pill reads as "done". */
      if(_addPhase2 || !_addFocused) return;
      /* v1.56 item 2: `relatedTarget` already says where focus is going. When it lands outside the
         sheet — which is exactly what iOS's accessory-bar ✓ does, blurring to nothing — there is
         nothing to disambiguate and nothing to wait for, so the close starts on the next frame
         instead of 120ms later. That 120ms was the whole reason this exit looked different from
         Cancel: the keyboard's own retraction is roughly 250ms, so by the time the sheet began to
         move it had already gone. It now starts while the keyboard is still on its way down.
         The deferral is kept for the ambiguous case (focus moving between controls in the sheet),
         where it is still the only way to tell the two apart. */
      const sheet0=document.getElementById("addSheet");
      const rt=e && e.relatedTarget;
      const goingOutside = !rt || !(sheet0 && sheet0.contains(rt));
      const finish=()=>{
        if(!addOpen) return;
        const sheet=document.getElementById("addSheet"); if(!sheet) return;
        const a=document.activeElement;
        if(a && a!==document.body && sheet.contains(a)) return;   // moved to another control in the sheet
        commitAddSheet();
      };
      if(goingOutside) requestAnimationFrame(finish); else setTimeout(finish, 120);
    });
  }
  document.addEventListener("click", (e)=>{
    if(quickEdit && !e.target.closest(".qpanel") && !e.target.closest("[data-qmore]")){ quickEdit=null; render(); }
  });
}

let __saveWarned = 0;
/* v3.73: a save the stopped client refused: kept, and sent by the next one */
function dbStopped(e){ if(!isAssertion(e)) return false; unsentKeep(); if(!storeAlive()) dbRecover(); return !_dbDown; }
async function save(){
  if(_itemSigsFor !== listCode) resetItemSigs();   // v2.51 S8: stamp what changed since the last merge, tombstone what went
  state.itemTomb = state.itemTomb || {};
  stampItems(state.items || [], _itemSigs, state.itemTomb, Date.now());
  state.itemTomb = pruneTomb(state.itemTomb, Date.now());
  if(_aside) return;   // v3.73: another window has the list; what changed here is merged in when this one takes it back
  try { localStorage.setItem(LS.cache, cacheText(state)); } catch(e){} homeSave(); shareSync();
  if(!configured || !listRef) return;   // v2.54: !listRef — the database starts after App Check (a change made before is merged in by the first snapshot)
  if(_newerData) return;   // never write over a newer app's data
  syncing = true;
  if(splitOn()){   // v2.58: only the items that changed, and the list record only when it changed (a tick is ONE small write)
    try {
      const code = listCode, writes = [];
      /* until the first items snapshot this phone does not know what the server holds — it would re-send every item. A change
         made meanwhile is stamped (ts) and written by the merge that snapshot runs. */
      if(_itemsSeen) (state.items||[]).forEach(it => { const id = String(it && it.id); if(!okItemId(id)) return;
        const r = _remoteItems.get(id);
        if(!r || r.gone || r.sig !== _isig(it) || r.ts !== (+it.ts||0)) writes.push({ ref: ref("lists", code, "items", id), data: Object.assign({}, it, { id }) }); });
      if(_itemsSeen) Object.entries(state.itemTomb||{}).forEach(([id,t]) => { if(!okItemId(id)) return; const r = _remoteItems.get(id);
        if(!(r && r.gone)) writes.push({ ref: ref("lists", code, "items", id), data: { id, gone:t } }); });
      /* v2.75: each moved part, after its first snapshot — only the records that differ from the server's */
      MOVED_PARTS.forEach(n => { if(partOn(n) && _partsSeen[n]) writes.push(...partWrites(n, code)); });
      if(writes.length) await putMany(writes);
      if(_frozenItems !== null){   // no list snapshot yet: items only
        const anyMoved = MOVED_PARTS.some(partOn), fz = _frozenParts;
        const doc = Object.assign(listDoc(state), { items:_frozenItems||[], itemTomb:_frozenTomb||{}, shopping:state.shopping||{}, parts:state.parts, v: anyMoved ? 4 : 3 });
        /* v2.75: a moved part's arrays stay as they were when it moved (the record stops growing) */
        if(partOn("regulars") && fz.regulars){ doc.buyAgain = fz.regulars.buyAgain; doc.baTomb = fz.regulars.baTomb; }
        if(partOn("prices") && fz.prices) doc.prices = fz.prices;
        if(partOn("spend") && fz.spend) doc.spend = fz.spend;
        const sig = JSON.stringify(Object.assign({}, doc, { items:0, itemTomb:0 }, partOn("regulars") ? { buyAgain:0, baTomb:0 } : {}, partOn("prices") ? { prices:0 } : {}, partOn("spend") ? { spend:0 } : {}));
        if(sig !== _lastDocSig){ await put(listRef, doc); _lastDocSig = sig; _lastDocSent = canon(unsentPick(doc)); } } }
    catch(e){ if(dbStopped(e)) return; console.error(e);
      if(Date.now()-__saveWarned > 5000){ __saveWarned = Date.now(); showToast("Not saved to the shared list yet — your changes are kept on this phone"); } }
    return; }
  try { await put(listRef, Object.assign(listDoc(state), { shopping: state.shopping||{}, itemTomb: state.itemTomb||{}, v: 2 })); }   // v2.49: only the fields the app knows (the rules refuse others)
  catch(e){ if(dbStopped(e)) return; console.error(e);
    if(Date.now()-__saveWarned > 5000){ __saveWarned = Date.now(); showToast("Not saved to the shared list yet — your changes are kept on this phone"); } }
}
/* v2.97 (the household: "+ Another — the keyboard opens, then disappears and the note is lost"): a redraw that nobody asked for
   (a message going away, a photo or a shared price arriving) never replaces a field someone is typing in — it waits until the
   field is left. render() rebuilds the page, so a focused input is swapped for a new one: the keyboard drops and what was typed
   since the last save goes. */
function typingNow(){ const a=document.activeElement; return !!(a && a.matches && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=color]), textarea') && a.isConnected); }
function softRender(){ if(!typingNow()){ render(); return; }
  const a=document.activeElement; if(a._softDue) return; a._softDue=true;
  a.addEventListener("blur", ()=>{ a._softDue=false; setTimeout(()=>{ if(!typingNow()) render(); else softRender(); }, 0); }, { once:true }); }
var _toastSeen = null;   // v3.43: the message already on screen (var: render() can run at boot)
function toastSteady(){ const e = document.getElementById("toast"); if(!e){ _toastSeen = null; return; }
  if(toast && _toastSeen === toast) e.style.animation = "none"; _toastSeen = toast || null; }   // v3.43 (the household: the message jumped up and down while tapping): a message already showing does not slide in again on a redraw
function showToast(msg){
  msg=t(msg);   // v2.45 a fixed message has its French in js/i18n.js; one built with values stays English
  toast=msg; toastAction=null;
  /* v1.46: a full render() would tear the focused search bar out of the document and drop the
     keyboard mid-add (reported for "Buy again"). While the sheet owns the screen, put the toast
     straight into the DOM instead — no re-render, so focus is never disturbed. */
  const as=document.getElementById("addSheet");
  if(addOpen && as){
    let t=document.getElementById("toast");
    if(!t || t.parentNode!==as){ t=document.createElement("div"); t.className="toast"; t.id="toast"; as.appendChild(t); }
    t.innerHTML=`<span>${esc(msg)}</span>`;
    /* .toast is position:fixed with left:50%/transform:translate(-50%,0) and a keyframe animation
       that also translates -50%. .addsheet.vvpin is position:fixed, so position:absolute anchors
       here to the sheet — but the centering has to be fully cancelled: the animation would beat the
       inline transform, hence animation:none, and width:fit-content keeps the pill shape now that
       left:0/right:0 would otherwise stretch it edge to edge. */
    t.style.position="absolute"; t.style.left="0"; t.style.right="0"; t.style.bottom="auto";
    t.style.top="14px"; t.style.margin="0 auto"; t.style.transform="none"; t.style.zIndex="60";
    t.style.animation="none"; t.style.width="fit-content"; t.style.maxWidth="calc(100% - 28px)";
    clearTimeout(_toastT);
    _toastT=setTimeout(()=>{ toast=null; const e=document.getElementById("toast"); if(e && e.parentNode) e.parentNode.removeChild(e); },1700);
    return;
  }
  /* v2.97: while someone types, the message is put in and taken out of the page directly — never a full redraw */
  if(typingNow()){ let e=document.getElementById("toast"); if(!e){ e=document.createElement("div"); e.className="toast"; e.id="toast"; (app||document.body).appendChild(e); }
    e.innerHTML=`<span>${esc(msg)}</span>`; clearTimeout(_toastT);
    _toastT=setTimeout(()=>{ toast=null; const x=document.getElementById("toast"); if(x && typingNow()) x.remove(); else softRender(); },1700); return; }
  render(); clearTimeout(_toastT); _toastT=setTimeout(()=>{ toast=null; if(typingNow()){ const x=document.getElementById("toast"); if(x) x.remove(); } else render(); },1700);
}
function snapState(){ return JSON.parse(JSON.stringify(state)); }
var SYNC_WARN_MS = 15000, _syncWarnT = 0;   // v3.39. var: the first render can come before this line runs
function syncChip(){
  if(!configured) return "";
  /* v1.43 item 3: a permanent "Synced" badge is noise — it says nothing 99% of the time, and the
     header's left slot now carries the store instead. Only render when there is news to give. */
  let cls="", label="";
  if(_dbDown) return `<button class="syncchip warn" id="syncWarn"><span class="dotind"></span>${t("Not saved yet")}</button>`;   // v3.73
  if(!netOnline){ cls="off"; label="Offline · saved"; }
  else if(syncing){
    /* v3.39 (the household: "Saving…" that never ends is not a good experience): after 15 s it says what is true — not saved to the
       shared list yet, kept on this phone — and a tap explains. Time in the background does not count. */
    const w = _pendSince ? Date.now() - _pendSince - _hiddenMs(_pendSince) : 0;
    if(w > SYNC_WARN_MS) return `<button class="syncchip warn" id="syncWarn"><span class="dotind"></span>${t("Not saved yet")}</button>`;
    cls="sav"; label="Saving…"; clearTimeout(_syncWarnT); _syncWarnT = setTimeout(()=>{ if(syncing) softRender(); }, SYNC_WARN_MS + 500); }
  else return "";
  return `<span class="syncchip ${cls}"><span class="dotind"></span>${label}</span>`;
}
/* v3.93 (the household, from the top bar mock-ups: A): one row on Shop and Plan. The list's name with what is left to buy beside it, then the
   shop, the receipt and the cards (none of them on Plan: O took its cards off on 27 December 2026), then the gear. Under the name, small: the shop you are at, Home included, or what is wrong with saving.
   A long name is cut and the count is not (they used to run into each other, and both under the ⋯). While a save is on its way
   there is only a dot in the margin, so the name does not move at every tick. */
function whichHTML(){ const ids = _whichOpen ? onbWhichIds() : []; if(!ids.length) _whichOpen = false; return ids.length ? onbWhichHTML(ids) : ""; }   // v4.06: closes by itself once the shop is known
function topRowHTML(open){ const shop = view !== "plan", st = shop ? activeStore() : null, at = !!(st && isRealStore(st.id)), nm = state.name || (getLists().find(l=>l.code===listCode)||{}).name || "Market List";
  const sc = syncChip(), quiet = sc.includes("syncchip sav"), said = updChip() + (quiet ? "" : sc);
  const ask = shop ? onbWhichIds().length > 0 : false;   // v4.06: where the shop's name goes, "Which shop?" while the app can't tell
  const sub = said || (st && storeName(st) ? `${at ? `<button class="hshop" id="hShop" aria-haspopup="dialog">${esc(storeName(st))}<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>` : `<span class="hshop">${esc(storeName(st))}</span>`}` : ask ? `<button class="hwhich" id="hWhich" aria-haspopup="dialog" aria-expanded="${_whichOpen?'true':'false'}">${t("Which shop?")}<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button>` : "");
  const ic = (id, svg, label, cls) => `<button class="hic${cls||""}" id="${id}" aria-label="${esc(label)}" title="${esc(label)}">${svg}</button>`;
  return `<header class="onerow">${quiet ? sc : ""}
        <div class="hname${said?" said":""}"><div role="heading" aria-level="1">${!shop ? `<span class="title disp tabttl">${t(planView==="recipes" ? "Recipes" : "Week")}</span>` : `<button class="title disp listswitch" id="listSwitch" aria-haspopup="dialog" aria-expanded="${listsOpen?'true':'false'}" aria-label="${esc(nm)}${open>0 ? ", "+tf("{n} to buy", { n:open }) : ""}"><span class="lsname">${esc(nm)}</span><span class="lschev" aria-hidden="true">${CHEV_BIG_SVG}</span>${open>0?`<span class="hcount">${open}</span>`:""}</button>`}</div>${sub?`<div class="hsub">${sub}</div>`:""}</div>
        <div class="hgrp">${shop ? ic("tcShop", PIN_SVG(23), tf("Shop: {x}", { x:(st && storeName(st)) || t("Auto-detect") }), at?" at":ask?" ask":"") + ic("tcRcpt", RECEIPT_SVG(23), t("Read receipt"), rcptNudgeOn()?" on":"") + ic("tcCard", CARD_SVG(24), cardsGet().length ? t("Show cards") : t("Add a membership card"), cardNudgeHTML()?" on":"") : ""}</div>
        <span class="smwrap"><button class="iconbtn hshare" id="${shop?"shopMenu":"shopMenuP"}" aria-label="${t("Settings")}" title="${t("Settings")}">${GEAR_TOP_SVG}</button>${IS_PREVIEW?`<span class="appver appver-pv">${esc(APP_VERSION + " · " + t("Preview data"))}</span>`:""}</span>
      </header>`; }
function showUndo(prev, msg){
  /* v3.17: the action is recorded in the undo log; Undo puts back only what it changed, and only where nothing changed since */
  const entry = undoRecord(prev, t(String(msg||"").replace(/<[^>]*>/g, "")));
  toast = msg;
  toastAction = { label:"Undo", fn:()=>{ toast=null; toastAction=null; clearTimeout(_toastT); undoApply(entry); } };
  render(); clearTimeout(_toastT);
  _toastT = setTimeout(()=>{ toast=null; toastAction=null; render(); }, 5000);
}
/* v3.68: a message with one next step ("Added to your recipes · Plan it") */
function showAction(msg, label, fn){ toast = msg; toastAction = { label, fn:()=>{ toast=null; toastAction=null; clearTimeout(_toastT); fn(); } };
  softRender(); clearTimeout(_toastT); _toastT = setTimeout(()=>{ toast=null; toastAction=null; softRender(); }, 6000); }
/* v3.17: the last few undoable actions. Session only — never stored or synced, so it is gone when the app is closed. */
var undoLog = [];   // v3.17: [{ id, label, at, before, after }] newest last, at most 5 — session only
const UNDO_KEYED = { items: i => String(i && i.id), buyAgain: e => baKey(e), templates: x => String(x && x.id) };
const UNDO_MAPS = ["itemTomb", "baTomb"];
const UNDO_SKIP = new Set(["shopping", "parts"]);   // presence and the storage layout are never undone
let undoSeq = 0;   // how many were ever recorded: says whether an action did something that can be taken back
/* v4.11: holding the + on a recipe's photo, or its back arrow */
function undoLast(){ const e = undoLog[undoLog.length-1]; if(e){ toast=null; toastAction=null; clearTimeout(_toastT); undoApply(e); } else showToast("Nothing to take back"); }
function undoRecord(prev, label){ undoSeq++; const entry = { id:uid(), label:String(label||""), at:Date.now(), before:prev, after:snapState() };
  undoLog.push(entry); while(undoLog.length > 5) undoLog.shift(); return entry; }
function undoApply(entry){ const k = undoLog.indexOf(entry); if(k < 0 || !entry) return;
  undoLog.splice(k, 1);
  const B = entry.before || {}, A = entry.after || {}, J = v => _psig(v === undefined ? null : v);   // keys in one order: the database hands a recipe back with them sorted, and Undo then took it for changed and did nothing
  let skipped = 0;
  for(const f of Object.keys(UNDO_KEYED)){ const key = UNDO_KEYED[f];
    const bm = new Map((B[f]||[]).map((x,i)=>[key(x), { x, i }])), am = new Map((A[f]||[]).map(x=>[key(x), x]));
    if(J(B[f]) === J(A[f])) continue;
    let cur = (state[f]||[]).slice();
    for(const id of new Set([...bm.keys(), ...am.keys()])){
      const b = bm.get(id), a = am.get(id), ci = cur.findIndex(x=>key(x)===id), now = ci >= 0 ? cur[ci] : undefined;
      if(J(b && b.x) === J(a)) continue;   // the action did not touch it
      if(J(now) !== J(a)){ skipped++; continue; }   // changed since: left as it is
      if(b){ const v = JSON.parse(JSON.stringify(b.x)); if(ci >= 0) cur[ci] = v; else cur.splice(Math.min(b.i, cur.length), 0, v); }
      else cur.splice(ci, 1);
      if(f === "items") markDirty(id); }
    state[f] = cur; }
  for(const f of UNDO_MAPS){ const bo = B[f]||{}, ao = A[f]||{}; if(J(bo) === J(ao)) continue;
    const cur = Object.assign({}, state[f]||{});
    for(const id of new Set([...Object.keys(bo), ...Object.keys(ao)])){ if(J(bo[id]) === J(ao[id])) continue;
      if(J(cur[id]) !== J(ao[id])) continue;   // a tombstone changed since: left, not counted
      if(id in bo) cur[id] = bo[id]; else delete cur[id]; }
    state[f] = cur; }
  for(const f of new Set([...Object.keys(B), ...Object.keys(A)])){ if(UNDO_KEYED[f] || UNDO_MAPS.includes(f) || UNDO_SKIP.has(f)) continue;
    if(J(B[f]) === J(A[f])) continue;
    if(f==="plan" && J(state[f]) !== J(A[f])){ state[f] = undoPlan(B[f]||{}, A[f]||{}, state[f]||{}, J); continue; }
    if(J(state[f]) !== J(A[f])) continue;   // changed since: left as it is (not counted — the message counts things a person sees: items, Regulars, occasions)
    if(f in B) state[f] = JSON.parse(JSON.stringify(B[f])); else delete state[f]; }
  save(); render();
  showToast(tf("Undone: {x}", { x:entry.label }) + (skipped ? " · " + tf("{n} changed since, left as they are", { n:skipped }) : "")); }

/* v3.86: the plan is one field, and a recipe's picture often arrives in the seconds after it is planned: Undo then said "Undone" and did nothing. When
   the plan has changed since, only the days and recipes the action touched are put back, each where nothing but a picture changed on it. */
function undoPlan(B, A, now, J){ const out = Object.assign({}, now), bare = r => { if(!r) return null; const o = Object.assign({}, r); delete o.pic; delete o.ph; return o; };
  for(const m of ["days","sent"]){ const b = B[m]||{}, a = A[m]||{}, c = Object.assign({}, now[m]||{}); for(const k of new Set([...Object.keys(b), ...Object.keys(a)])) if(J(b[k])!==J(a[k]) && J(c[k])===J(a[k])){ if(k in b) c[k] = JSON.parse(J(b[k])); else delete c[k]; } out[m] = c; }
  for(const m of ["recipes","saved"]){ const by = L => new Map((L||[]).map(x=>[x.id, x])), b = by(B[m]), a = by(A[m]), c = (now[m]||[]).slice();
    for(const id of new Set([...b.keys(), ...a.keys()])){ const x = b.get(id), i = c.findIndex(y=>y.id===id); if(J(x)===J(a.get(id)) || J(bare(c[i]))!==J(bare(a.get(id)))) continue;
      const pics = i>=0 && x ? Object.assign(c[i].pic ? { pic:c[i].pic } : {}, c[i].ph ? { ph:c[i].ph } : {}) : {}, v = x && Object.assign(JSON.parse(J(x)), pics); if(i<0) c.push(v); else if(v) c[i] = v; else c.splice(i, 1); }
    out[m] = c; }
  if(J(B.cols)!==J(A.cols) && J(now.cols)===J(A.cols)){ if(B.cols) out.cols = B.cols.slice(); else delete out.cols; }   // v4.05: the collections' names
  return out; }

/* ---- actions ---- */
function addEntries(text, override){
  if(!override && addOpen && addFromCat) override = addFromCat;   // v2.37: typed in the sheet opened from a category's "+" tile — it goes in that category
  const parsed = parseInput(text); if(!parsed.length) return;
  for(const e of parsed){
    const cat = override || e.cat;
    const ex = itemTwin(e.name, cat, "");   // v2.70: never fold a plain name into one with a note
    if(ex){ if(e.qty>1) ex.qty=(ex.qty||1)+e.qty; if(e.weight) ex.weight=e.weight; markDirty(ex.id); continue; }   // the TYPED weight only, not the dictionary's
    const known = knownEntry(e.name);
    const wt = e.weight || (known&&known.weight) || "";
    if(cat) putItem({name:e.name, qty:e.qty, cat, sub:(known&&known.cat===cat&&known.sub)||"", weight:wt}, {fresh:true, catFixed:!!override});
    else { const g=(known&&known.cat)||guessCat(e.name); putItem({name:e.name, qty:e.qty, cat:g||"others", sub:(known&&known.sub)||"", weight:wt}, {fresh:true}); }
  }
  save(); renderKeepingAdd();
}
/* ---- THE ADD FLOW (v3.00) ----
   Every item reaches the list through putItem(); itemTwin() is "already on the list". The rules:
   (1) an item is its name + note (v2.70) — "Milk" and "Milk · lactose free" are two;
   (2) a twin on the list is never duplicated — typed and Smart add add to its count when a count above 1 was given ("more"),
       occasions and the 10% shop take the larger count ("max"), Regulars and predictions leave it as it is ("keep");
   (3) a new item always carries name, qty, cat, sub, weight, note, where (+ tags, ph when given);
   (4) its category goes through newCat() unless it is the person's own pick or a stored one (catFixed);
   (5) every add is marked dirty and logged in the history (bulk adds with their own message are quiet). */
function itemTwin(name, cat, note, o){ o=o||{};   // the unticked item this one would be a second copy of
  const n=String(name||"").trim().toLowerCase(), nk=noteKey(note);
  const same=state.items.filter(i=>!i.checked && String(i.name||"").trim().toLowerCase()===n && (!o.sameCat || i.cat===cat));
  return same.find(i=>noteKey(i.note)===nk && i.cat===cat) || same.find(i=>noteKey(i.note)===nk) || (o.anyNote ? same[0] : null) || null; }
function putItem(e, o){ o=o||{};
  const name=String(e.name||"").trim(); if(!name) return null;
  const note=String(e.note||"").trim().slice(0,140), qty=Math.max(1, +e.qty||1);
  const twin = o.fresh ? null : itemTwin(name, e.cat, note, o);
  if(twin){
    if(o.qty==="max") twin.qty=Math.max(+twin.qty||1, qty);
    else if(o.qty==="more"){ if(qty>1) twin.qty=(+twin.qty||1)+qty; }
    /* "keep" (the default): the one on the list is left as it is */
    if(o.qty==="more" && e.weight) twin.weight=e.weight;
    if(o.qty==="more" && e.sub) twin.sub=e.sub;
    markDirty(twin.id); return { item:twin, added:false }; }
  const it={ id:uid(), name, qty, cat: o.catFixed ? e.cat : newCat(e.cat||"others", name), sub:e.sub||"", weight:e.weight||"",
    note, where:e.where||"", checked:false, by:me };
  const tg=Array.isArray(e.tags) ? e.tags.slice() : []; if(tg.length || o.tags) it.tags=tg;
  if(e.ph) it.ph=e.ph;   // v2.96 PHOTOS hook
  state.items.push(it); markDirty(it.id); if(!o.quiet) histLog("add", name);
  return { item:it, added:true }; }
/* v2.72: when the first tick makes the cart bar appear, the list drops and a quick second tap at the same spot lands
   on the cart's head and unfolds it. The head ignores a tap while the bar is still sliding in (its .drop animation,
   ≈0.3 s) — only then does the list move; a tap on a cart already there is always taken. Tied to the animation, not a
   clock, so a slow phone (or test runner) that draws late is not penalised. var: read before any tick. */
var _lastTickAt = 0, _cartDropping = false, _cartDropAt = 0;
function toggleItem(id){ _lastTickAt = Date.now(); const it=state.items.find(i=>i.id===id); if(it){
  if(!it.checked){ lastPop=id; playTick(true); vibrate(8); setTimeout(()=>{ if(lastPop===id) lastPop=null; },350); }
  else { playTick(false); vibrate(5); }
  it.checked=!it.checked; if(it.checked){ tripSign(); it.checkedBy=me; it.checkedAt=Date.now(); it.checkedStore = (()=>{ const s=activeStore(); return (s && isRealStore(s.id)) ? s.id : ""; })(); if(it.checkedStore) onbVisit(it.checkedStore); shoppingMark(); /* v2.23 R19 — v2.29: the AI order learns at the finish (sweep), not here */ } markDirty(id); save(); render(); } }
/* A24 shared Buy-again is conflict-free across devices. Each entry carries a `ts`
   (last-touched) and deletions are recorded as tombstones in `state.baTomb`
   ({key: ts}). On every server snapshot we LWW-merge remote+local instead of
   letting the whole-doc write clobber the other person's additions — so items
   checked off on one phone can't silently vanish from another. Cap 250. */
const BA_CAP = 500;
/* v2.68 (the household): a Regular is its name, category AND note — "Chili · large, red" and "Chili · small, green" are two.
   noteKey makes the parts' order and case not matter. A Regular with no note keeps exactly the pre-v2.68 key, so stored
   tombstones (baTomb) and every Regular already saved stay valid. */
function noteKey(n){ return String(n||"").toLowerCase().split(",").map(x=>x.trim()).filter(Boolean).sort().join(","); }
function baKey(e){ const nk=noteKey(e.note); return (e.name||"").toLowerCase()+"|"+e.cat+(nk?"|"+nk:""); }
function baForget(name,cat,note){ (state.baTomb||(state.baTomb={}))[baKey({name,cat,note})] = Date.now(); }
function regFind(name,cat,note){ const k=baKey({name,cat,note}); return state.buyAgain.find(x=>baKey(x)===k); }
function regDrop(name,cat,note){ const k=baKey({name,cat,note}); state.buyAgain=state.buyAgain.filter(x=>baKey(x)!==k); }
/* an unticked list item that is this Regular: same name, category and note */
function itemIsReg(i,name,cat,note){ return !i.checked && (i.name||"").toLowerCase()===String(name||"").toLowerCase() && i.cat===cat && noteKey(i.note)===noteKey(note); }
function baMerge(listA, tombA, listB, tombB){
  const tomb = Object.assign({}, tombA||{});
  for(const k in (tombB||{})) tomb[k] = Math.max(tomb[k]||0, tombB[k]);
  const best = {};
  for(const e of (listA||[]).concat(listB||[])){ const k=baKey(e), ts=e.ts||0;
    if(!best[k] || ts >= (best[k].ts||0)) best[k] = Object.assign({}, e, {ts}); }
  const out = [];
  for(const k in best){ const e=best[k]; if((tomb[k]||0) > (e.ts||0)) continue; out.push(e); }
  out.sort((x,y)=>(y.ts||0)-(x.ts||0));
  for(const k in tomb){ if(best[k] && (tomb[k]||0) <= (best[k].ts||0)) delete tomb[k]; }   // re-added after delete → drop stale tombstone
  const cutoff = Date.now() - 120*864e5;                                                    // prune tombstones older than 120 days
  for(const k in tomb){ if(tomb[k] < cutoff) delete tomb[k]; }
  return { list: out.slice(0,BA_CAP), tomb };
}
function baSig(list, tomb){
  return (list||[]).map(e=>baKey(e)+"@"+(e.ts||0)).sort().join(";")+"#"+Object.keys(tomb||{}).sort().map(k=>k+"@"+tomb[k]).join(";");
}
function purchMerge(A, B){                                          // B4 conflict-free union of two purchase-history maps
  const out={}, keys=new Set([...Object.keys(A||{}), ...Object.keys(B||{})]);
  for(const k of keys){ const a=(A||{})[k], b=(B||{})[k];
    const all=[...((a&&a.ts)||[]), ...((b&&b.ts)||[])].sort((x,y)=>x-y), ts=[];
    for(const t of all){ if(!ts.length || t-ts[ts.length-1] > 6*3600000) ts.push(t); }   // collapse same-trip re-sweeps (<6h) across devices
    const aLast=(a&&a.ts&&a.ts.length)?a.ts[a.ts.length-1]:0, bLast=(b&&b.ts&&b.ts.length)?b.ts[b.ts.length-1]:0;
    const m = (b && bLast>=aLast) ? b : (a||b);                     // newer record wins for the cosmetic fields
    out[k]={ name:m.name, cat:m.cat, qty:m.qty||1, weight:m.weight||"", sub:m.sub||"", ts:ts.slice(-8) };
  }
  return out;
}
function purchSig(p){ return Object.keys(p||{}).sort().map(k=>k+"@"+((p[k].ts||[]).join(","))).join(";"); }
/* v2.09: price memory — what the household paid, per item, per store, per date, from receipts it chose
   to read. It lives in the list's own document (state.prices), so it is shared with the people on the
   list and nobody else. { key: [{ p, s, sn, d, q, w, t }] }, oldest first: p price in dollars, s store
   id ("" if not a saved store), sn store name, d YYYY-MM-DD, q qty, w weight, t when recorded. At most 8
   per item and 600 items, so the list document stays far under Firestore's 1 MiB limit.
   v2.72: also n the noteKey of the item's note (omitted when empty), u the unit price and per "kg" | "l" | "each"
   (what u is for). Records from before v2.72 have none of the three and are read as before. 12 per item now, since
   several notes (cubes, steak) share one name's bucket. */
const PRICE_PER_ITEM = 12, PRICE_ITEMS = 600;
function priceWord(w){ return (w.length>3 && /s$/.test(w) && !/ss$/.test(w)) ? (/ies$/.test(w) ? w.slice(0,-3)+"y" : w.slice(0,-1)) : w; }
function priceKey(name){ return String(name||"").toLowerCase().replace(/[^a-z0-9 ]+/g," ").split(/\s+/).filter(Boolean).map(priceWord).join(" "); }
function priceLastT(a){ return (a && a.length) ? (a[a.length-1].t||0) : 0; }
function priceRecord(name, rec){ const k=priceKey(name); if(!k) return;
  if(!state.prices || typeof state.prices!=="object") state.prices={};
  /* the same receipt read twice is one record, not two */
  const a=(state.prices[k]||[]).filter(x=>!(x.d===rec.d && x.sn===rec.sn && Math.abs((+x.p||0)-rec.p)<0.005)
    && !(rec.f && x.f && x.s===rec.s));   // v3.19: a shelf price replaces that chain's last one, so the weekly feed never pushes receipts out of the 12
  a.push(rec); state.prices[k]=a.slice(-PRICE_PER_ITEM);
  const ks=Object.keys(state.prices);
  if(ks.length>PRICE_ITEMS && !partOn("prices")){   // v2.75: the cap kept ONE record small; as records of their own, no key is evicted
    ks.sort((x,y)=>priceLastT(state.prices[x])-priceLastT(state.prices[y])); ks.slice(0, ks.length-PRICE_ITEMS).forEach(x=>{ delete state.prices[x]; }); } }
/* whole-word containment either way: the receipt's "free range egg" answers for the list's "egg" */
function priceWordsIn(a, b){ return (" "+b+" ").indexOf(" "+a+" ")>=0; }
function priceLookup(name){ const P=state.prices||{}, k=priceKey(name); if(!k) return null; if(P[k] && P[k].length) return P[k];
  let best=null; for(const key in P){ if(!(P[key]||[]).length) continue;
    if((k.length>=3 && priceWordsIn(k,key)) || (key.length>=3 && priceWordsIn(key,k))){ if(!best || priceLastT(P[key])>priceLastT(best)) best=P[key]; } }
  return best; }
function priceMoney(p){ return "$"+(Math.round((+p||0)*100)/100).toFixed(2); }
/* v2.72: a weight as written ("3.180 kg", "500g", "2 L") → { per:"kg"|"l", amt } in kilos or litres, else null */
function priceAmt(w){ const m=String(w||"").toLowerCase().replace(",",".").match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/); if(!m) return null;
  const v=parseFloat(m[1]); if(!(v>0)) return null;
  return (m[2]==="kg"||m[2]==="g") ? { per:"kg", amt:m[2]==="g"?v/1000:v } : { per:"l", amt:m[2]==="ml"?v/1000:v }; }
/* v2.72: the best record for an item { name, note }: same note first, else one with no note (any note when the item has
   none); within that, the newest at store sid, else the newest anywhere. An item WITH a note whose every record has a
   different note gets null — a cubes estimate from a steak price is worse than none. */
function priceFor(item, sid){ const a=priceLookup(item && item.name); if(!a || !a.length) return null;
  const nk=noteKey(item.note);
  const pick=f=>{ let r=null; for(let k=a.length-1;k>=0;k--){ if(f(a[k]) && sid && sameShop(a[k].s, sid)){ r=a[k]; break; } }
    if(!r) for(let k=a.length-1;k>=0;k--){ if(f(a[k])){ r=a[k]; break; } } return r; };
  if(!nk) return pick(()=>true);
  return pick(x=>x.n===nk) || pick(x=>!x.n) || null; }
/* v2.72: what a record says it cost — "$32.99/kg", "$2.50 each", or the line total for old records */
function priceUnitTxt(r){ if((r.per==="kg"||r.per==="l") && +r.u>0) return priceMoney(r.u)+(r.per==="kg"?"/kg":"/L");
  if(r.per==="each" && (+r.q||1)>1 && +r.u>0) return tf("{x} each", { x:priceMoney(r.u) });
  return priceMoney(r.p); }
/* v2.17: what the cart is likely to cost, from the prices this household has read off its receipts. Each item uses
   its newest price at the store you are in (else its newest anywhere), as a unit price times the quantity on the
   list. Items with no price are left out and counted, so the total never pretends to be complete. */
function cartEstimate(){ const s=activeStore(), sid=(s && s.id) || "";
  let total=0, priced=0, n=0;
  for(const i of state.items){ if(!i.checked) continue; n++;
    const r=priceFor(i, sid); if(!r) continue;
    /* v2.72: a price per kilo / litre times the item's weight ("800g" → 0.8, 3 × "200g" → 0.6); with no readable
       weight, what that purchase cost, once. Per item (and old records with no per): unit × qty, as before. */
    if((r.per==="kg"||r.per==="l") && +r.u>0){ const w=priceAmt(i.weight);
      if(w && w.per===r.per){ total+=(+r.u)*w.amt*Math.max(1, +i.qty||1); priced++; }
      else if(+r.p>0){ total+=+r.p; priced++; }
      continue; }
    const unit=(+r.p||0)/Math.max(1, +r.q||1); if(!(unit>0)) continue;
    total+=unit*Math.max(1, +i.qty||1); priced++; }
  return { total:Math.round(total*100)/100, priced, n }; }
function priceDay(d){ try{ return new Date(d+"T00:00:00").toLocaleDateString(dateLoc(),{day:"numeric",month:"short"}); }catch(e){ return d||""; } }
/* "Last paid $5.50 at Coles Dandenong · 2 Oct", plus the latest at up to two other stores. */
function priceLine(name, o){ const a=priceLookup(name), sn=r=>shopTitle(r.s, r.sn); if(!a || !a.length) return "";   // v4.11: the shop, not the branch
  /* v2.72: o.note picks the last record the way priceFor does; a per-kilo record shows its unit price */
  const last=priceFor({ name, note:(o && o.note)||"" }, ""); if(!last) return "";
  /* v2.70: compact — one muted line for the Edit item title row: the last price and its shop */
  if(o && o.compact){ const l=last; return `<span class="pricemem pricemem-c">${priceUnitTxt(l)}${l.sn?` · ${esc(sn(l))}`:""}</span>`; }
  const seen={}, others=[]; seen[sn(last)]=1;
  for(let i=a.length-2;i>=0 && others.length<2;i--){ const x=a[i]; if(seen[sn(x)]) continue; seen[sn(x)]=1; others.push(x); }
  return `<div class="pricemem">Last paid <b>${priceUnitTxt(last)}</b>${last.sn?` at ${esc(sn(last))}`:""} · ${esc(priceDay(last.d))}${others.map(x=>`<span class="pricemem-o">${priceMoney(x.p)}${x.sn?` at ${esc(sn(x))}`:""} · ${esc(priceDay(x.d))}</span>`).join("")}</div>`; }
/* v3.19 shelf prices (docs/price-feed.md): pinned supermarket products, priced once a week through /api/prices (Apify).
   state.feedPins: priceKey(name) → { coles?, woolworths?, aldi? } each { id, name, size }; state.feedAt: the last refresh.
   The Edit item draft lives on editing._feed (applyEdit and saveBA copy fields by name, so it never reaches an item) and is
   written to state.feedPins only on Save. */
const FEED_CHAINS = ["coles", "woolworths", "aldi"], CHAIN_LABEL = { coles:"Coles", woolworths:"Woolworths", aldi:"ALDI" };
const FEED_WEEK = 7*24*3600*1000;
var _feedTried = false;   // var: once per launch
function feedPinsFor(name){ const k=priceKey(name); return (k && state.feedPins && state.feedPins[k]) || null; }
function feedDraft(){ if(!editing._feed) editing._feed = { pins:Object.assign({}, feedPinsFor(editing.name)||{}), open:false, res:{}, dirty:false }; return editing._feed; }
function feedErr(c){ return c==="not_configured" ? t("Shelf prices are not set up yet (see docs/price-feed.md).")
  : (c==="feed_key" || c==="feed_credit" || c==="feed_actor" || c==="feed_shape") ? t("The price service did not answer as expected — tell the person who set it up.")
  : c==="timeout" ? t("The price service took too long. Try again.")
  : c==="quota" ? t("The free reading allowance is used up for today. Try again tomorrow.")
  : t("Couldn't reach the price service."); }
function feedSecHTML(){ if(!feedOn() || !editing) return ""; const f=feedDraft();
  const val = FEED_CHAINS.filter(c=>f.pins[c]).map(c=>CHAIN_LABEL[c]).join(" · ") || t("None");
  const ON = "background:var(--btn);border-color:var(--btn);color:#fff";
  const chip = (c, p, key, on) => `<button class="catchip" data-feed-pick="${c}|${key}" aria-pressed="${on}" style="${on?ON:''}">${esc(p.name||p.id)}${p.size?` · ${esc(p.size)}`:""}${p.price?` · ${priceMoney(p.price)}`:""}</button>`;
  return `<div class="edcell" data-row="feed"${f.open?' data-open="1"':''}><button class="editsec" id="efHead" aria-expanded="${f.open}" aria-label="${t("Shelf prices")}"><span class="editsec-l">${t("Shelf prices")}</span><span class="editsec-v"><span class="edval">${esc(val)} <span class="editsec-ch">${f.open?'▾':'▸'}</span></span></span></button>
    ${f.open ? FEED_CHAINS.map(c=>{ const r=f.res[c]||{}, pin=f.pins[c], prods=r.products||[];
      const pinChip = (pin && !prods.some(p=>p.id===pin.id)) ? chip(c, pin, "pin", true) : "";
      return `<div class="feedgrp" data-feed-chain="${c}"><div class="optsub">${esc(CHAIN_LABEL[c])}</div>
      <div class="edchips">${pinChip}${prods.map((p,i)=>chip(c, p, i, !!(pin && pin.id===p.id))).join("")}<button class="catchip" data-feed-search="${c}" style="border-style:dashed;font-weight:800"${r.busy?" disabled":""}>${t("Search")}</button></div>
      ${r.busy ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${esc(tf("Searching {x}…", { x:CHAIN_LABEL[c] }))}</div>`
        : r.err ? `<div class="rcbusy" role="status" aria-live="polite">${esc(r.err)}</div>`
        : (r.products && !prods.length) ? `<div class="rcbusy" role="status" aria-live="polite">${t("Nothing found.")}</div>` : ""}</div>`; }).join("") : ""}</div>`; }
function feedSearch(c){ const f=editing && editing._feed; if(!f) return; const q=String(editing.name||"").trim().slice(0,60); if(!q) return;
  f.res[c] = { busy:true }; renderSheet();
  const ctl=(typeof AbortController!=="undefined") ? new AbortController() : null;
  const timer=setTimeout(()=>{ if(ctl) ctl.abort(); }, 55000);
  const done = r => { clearTimeout(timer); if(!editing || editing._feed!==f) return; f.res[c]=r; renderSheet(); };
  apiFetch("/api/prices", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ mode:"search", chain:c, q }), signal: ctl ? ctl.signal : undefined })
    .then(r=>r.json().catch(()=>({})).then(j=>({ ok:r.ok, j })))
    .then(({ok,j})=>{ if(!ok){ uiTrail("prices search failed: " + ((j && j.code) || "http")); done({ err:feedErr(j && j.code) }); return; }
      done({ products:(Array.isArray(j.products)?j.products:[]).slice(0,8) }); })
    .catch(e=>{ done({ err:feedErr(e && e.name==="AbortError" ? "timeout" : "") }); }); }
function feedPick(c, key){ const f=editing && editing._feed; if(!f) return; const r=f.res[c]||{};
  const p = key==="pin" ? f.pins[c] : (r.products||[])[+key]; if(!p) return;
  if(f.pins[c] && f.pins[c].id===p.id) delete f.pins[c]; else f.pins[c] = { id:String(p.id), name:String(p.name||"").slice(0,120), size:String(p.size||"").slice(0,40) };
  f.dirty = true; renderSheet(); }
/* on Save: the draft goes to the list under the item's (possibly new) name */
function feedCommit(oldName){ const f=editing && editing._feed; if(!f || !f.dirty) return;
  const k=priceKey(editing.name); if(!k) return;
  const m=Object.assign({}, state.feedPins||{}), ok=priceKey(oldName||"");
  if(ok && ok!==k) delete m[ok];
  const pins={}; FEED_CHAINS.forEach(c=>{ if(f.pins[c]) pins[c]=f.pins[c]; });
  if(Object.keys(pins).length) m[k]=pins; else delete m[k];
  state.feedPins = m; }
/* the weekly refresh: once per launch, after the list loaded; one phone does it (feedAt is saved FIRST) */
function feedRefreshSoon(){ if(_feedTried) return; _feedTried = true; setTimeout(()=>feedRefreshMaybe(), 4000); }
function feedRefreshMaybe(tries){ if(!feedOn()) return;
  const P=state.feedPins||{}, pins=[], who={};
  Object.keys(P).forEach(k=>{ FEED_CHAINS.forEach(c=>{ const p=P[k] && P[k][c]; if(p && p.id){ pins.push({ chain:c, id:p.id }); (who[c+"|"+p.id] = who[c+"|"+p.id] || []).push(k); } }); });
  if(!pins.length) return;
  if(Date.now() - (+state.feedAt||0) <= FEED_WEEK) return;
  /* a list whose prices are records of their own: wait until they have arrived, so the merge does not lose them */
  if(partOn("prices") && !_partsSeen.prices){ if((tries||0) < 10) setTimeout(()=>feedRefreshMaybe((tries||0)+1), 3000); return; }
  state.feedAt = Date.now(); save();
  const today = dayKey(new Date()), chunks=[];
  for(let i=0;i<pins.length;i+=60) chunks.push(pins.slice(i, i+60));
  let got = 0;
  /* a failure is logged and feedAt kept: the next try is in a week. Resetting it on a feed_* error would make every launch
     of every phone call a feed that is broken until the owner fixes its settings — and each call is counted and costs. */
  chunks.reduce((pr, ch)=>pr.then(()=>{ const ctl=(typeof AbortController!=="undefined") ? new AbortController() : null; const timer=setTimeout(()=>{ if(ctl) ctl.abort(); }, 55000);
    return apiFetch("/api/prices", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ mode:"refresh", pins:ch }), signal: ctl ? ctl.signal : undefined })
      .then(r=>r.json().catch(()=>({})).then(j=>({ ok:r.ok, j })))
      .then(({ok,j})=>{ clearTimeout(timer); if(!ok){ console.warn("[feed] refresh failed: " + ((j && j.code) || "http")); uiTrail("prices refresh failed: " + ((j && j.code) || "http")); return; }
        (Array.isArray(j.prices)?j.prices:[]).forEach(x=>{ const p=+x.price; if(!(p>0) || !CHAIN_LABEL[x.chain]) return;
          (who[x.chain+"|"+x.id]||[]).forEach(k=>{ priceRecord(k, { p, q:1, s:"feed-"+x.chain, sn:CHAIN_LABEL[x.chain]+" online", d:today, w:String(x.size||""), t:Date.now(), f:1 }); got++; }); }); })
      .catch(e=>{ clearTimeout(timer); console.warn("[feed] refresh failed: " + (e && e.name==="AbortError" ? "timeout" : "network")); }); }), Promise.resolve())
    .then(()=>{ if(got){ save(); softRender(); } }); }
/* a receipt line ticks off the list item it names — same whole-word rule, unchecked items only */
function rcMatchItem(name, used){ const k=priceKey(name); if(!k) return null;
  return state.items.find(i=>!i.checked && !(used && used.has(i.id)) && (()=>{ const ik=priceKey(i.name); return ik && (ik===k || (ik.length>=3 && priceWordsIn(ik,k)) || (k.length>=3 && priceWordsIn(k,ik))); })()) || null; }
function moveToBuyAgain(entries){
  state.baTomb = state.baTomb || {};
  for(const e of entries){ const k=baKey(e);
    const old=state.buyAgain.find(x=>baKey(x)===k);   // v2.56: a Regular keeps its place (pos) when it is saved again
    state.buyAgain = state.buyAgain.filter(x=>baKey(x)!==k);
    delete state.baTomb[k];
    const ne={name:e.name,cat:e.cat,qty:e.qty||1,weight:e.weight||"",sub:e.sub||"",note:e.note||"",where:e.where||"",ts:Date.now()};
    if(regTags(old).length) ne.tags=regTags(old);   // v2.76: the Regular's own flags stay; the trip's flags do not become the Regular's
    if(e.ph) ne.ph=e.ph;   // v2.96 PHOTOS hook: the photo travels with the item
    if(old && typeof old.pos==="number") ne.pos=old.pos;
    state.buyAgain.unshift(ne); }
  state.buyAgain = state.buyAgain.slice(0,BA_CAP);
}
function sweep(msg){ const checked=state.items.filter(i=>i.checked); if(!checked.length) return;
  if(locState && locState.nearId && locState.here && Date.now()-locState.ts < 3600*1000) learnSpot(locState.nearId, locState.here, locState.acc);   // v3.40
  const prev=snapState();
  /* v2.29: a tick is not a purchase until the shop is finished — a wrong tap, untapped or not, no longer teaches the
     shop order. The order is learned here, from what is still ticked, in the order it was ticked. */
  if(shopMode) checked.slice().sort((a,b)=>(a.checkedAt||0)-(b.checkedAt||0)).forEach(i=>aiRecordCheck(i.cat, i.name));
  lastCartSet(checked);   // v2.31: what was ticked, in tick order, for the receipt read afterwards to be matched against
  recordPurchase(checked.map(i=>({name:i.name,cat:i.cat,qty:i.qty||1,weight:i.weight||"",sub:i.sub||""})));   // B4 log purchase cadence
  moveToBuyAgain(checked.map(i=>({name:i.name,cat:i.cat,qty:i.qty||1,weight:i.weight||"",sub:i.sub||"",note:i.note||"",where:i.where||"",...(i.ph?{ph:i.ph}:{})})));   // v2.96 PHOTOS hook: ph
  for(const i of checked){ histLog("buy", i.name); histLog("regadd", i.name); }
  state.items = state.items.filter(i=>!i.checked);
  cardNudgeSet();   // v2.32 (item 13): the card, or an offer to add one, at the top of the page — above "Got the receipt?"
  aiPublish(); rcptNudgeSet(); shoppingClear(); tripSet(null); save(); render(); showUndo(prev, msg || (checked.length+" saved to Regulars")); }   // v2.10: msg from autoFinishAt
/* v1.10 add-sheet variant of restore(): copies the regular onto the list but KEEPS it in
   Buy-again, so the sheet row stays put and flips to ✓ (second tap bumps quantity). */
function addFromRegular(name,cat,note){ playPlan(true);
  const entry = regFind(name,cat,note) || {name,cat,qty:1,note:note||""};
  const ex = state.items.find(i=>itemIsReg(i,name,cat,note));
  if(!ex) putItem({name:entry.name, qty:entry.qty, cat:entry.cat, weight:entry.weight, sub:entry.sub, note:entry.note, where:entry.where, tags:regTags(entry), ph:entry.ph}, {fresh:true, catFixed:true, tags:true});   // v2.96 PHOTOS hook: ph; v3.00: the add flow
  save(); renderKeepingAdd();
}
function restore(name,cat,note){ playPlan(true);
  const entry = regFind(name,cat,note) || {name,cat,qty:1,note:note||""};
  const ex = state.items.find(i=>itemIsReg(i,name,cat,note));
  if(!ex) putItem({name:entry.name, qty:entry.qty, cat:entry.cat, weight:entry.weight, sub:entry.sub, note:entry.note, where:entry.where, tags:regTags(entry), ph:entry.ph}, {fresh:true, catFixed:true, tags:true});   // v2.96 PHOTOS hook: ph; v3.00: the add flow
  histLog("regrm", entry.name);
  regDrop(name,cat,note);
  save(); render();
}

/* item edit */
function saveEdit(){ if(!editing||!editing.name.trim()) return;
  applyEdit(); editing=null; save(); render(); }
function applyEdit(){   // v2.65: saveEdit's field updates, without closing (saveEverywhere uses it too)
  const it=state.items.find(i=>i.id===editing.id);
  if(it){ if(it.cat!==editing.cat) delete it.pos;   // v2.57 item 10a: a dragged place belongs to its category
    it.name=editing.name.trim(); it.qty=Math.max(1,editing.qty||1); it.cat=editing.cat; catFixFollow(it.name, it.cat); it.sub=editing.sub||null; it.starred=!!editing.starred; it.weight=editing.weight||""; it.tags=Array.isArray(editing.tags)?editing.tags:[]; it.note=String(editing.note||"").trim().slice(0,140); it.where=editing.where||"";
    if(editing.ph) it.ph=editing.ph; else delete it.ph; } }   // v2.96 PHOTOS hook: editing is a copy of the item, so it carries ph
/* v2.65 (the household): one Save. An item on the list is saved there AND as a Regular; a Regular is saved as a Regular
   AND, when it is on the list (an unticked item of the same name and category), on the list too. */
function regularFrom(e, orig){ const nm=String(e.name||"").trim(); if(!nm) return false;
  state.baTomb = state.baTomb || {};
  const o=orig||e, oldK=baKey({ name:String(o.name||"").trim(), cat:o.cat, note:o.note }), newK=baKey({ name:nm, cat:e.cat, note:e.note });   // v2.68: the note is part of the key
  let idx=state.buyAgain.findIndex(x=>baKey(x)===oldK); const byOrig=idx>=0;
  if(idx<0) idx=state.buyAgain.findIndex(x=>baKey(x)===newK);
  const old = idx>=0 ? state.buyAgain[idx] : null;
  if(byOrig && oldK!==newK) baForget(o.name, o.cat, o.note);   // renamed, moved or re-noted → forget the old key (a Regular already at the new key is merged: the filter below drops it, the newer fields win)
  state.buyAgain = state.buyAgain.filter(x=>x!==old && baKey(x)!==newK);
  delete state.baTomb[newK];
  const ne={ name:nm, cat:e.cat, qty:Math.max(1,e.qty||1), weight:e.weight||"", sub:e.sub||"", note:String(e.note||"").trim().slice(0,140), where:e.where||"", ts:Date.now() };
  if(old && old.cat===e.cat && typeof old.pos==="number") ne.pos=old.pos;   // v2.56: a Regular keeps its place in the same category
  if(regTags(old).length) ne.tags=regTags(old);   // v2.76: the Regular keeps its own flags (a list item's flags are for this trip)
  { const ph = e.ph!==undefined ? e.ph : (old && old.ph); if(ph) ne.ph=ph; }   // v2.96 PHOTOS hook: the item's photo, else the Regular's own
  if(old) state.buyAgain.splice(Math.min(idx, state.buyAgain.length), 0, ne); else state.buyAgain.unshift(ne);
  state.buyAgain = state.buyAgain.slice(0,BA_CAP);
  if(!old) histLog("regadd", nm);
  return true; }
/* v2.90 (the household): another item of the same name, with its own note — Save first (the same path), then a fresh one */
function anotherItem(src){   // v2.96: deliberately WITHOUT the photo (no ph) — another item of the same name starts with none
  return putItem({name:src.name, qty:1, cat:src.cat, sub:src.sub, where:src.where, tags:[]}, {fresh:true, catFixed:true, tags:true}).item; }
function editAnother(){ if(!editing || editing.kind!=="item") return;
  const src={ name:(editing.name||"").trim(), cat:editing.cat, sub:editing.sub, where:editing.where };
  saveEverywhere(); if(editing) return;   // Save refused (no name) — stay
  const ni=anotherItem(src); save();
  editing={ kind:"item", ...ni }; render();
  const n=document.getElementById("editNote"); if(n) n.focus(); }
function saveEverywhere(){ if(!editing) return;
  if(editing.kind==="item"){ if(!(editing.name||"").trim()) return;
    const it=state.items.find(i=>i.id===editing.id); const orig = it ? { name:it.name, cat:it.cat, note:it.note||"" } : null;   // before applyEdit changes it
    feedCommit(it ? it.name : editing.name);   // v3.19: the pins chosen in Shelf prices
    applyEdit();
    regularFrom({ name:editing.name, cat:editing.cat, qty:editing.qty, weight:editing.weight, sub:editing.sub, note:editing.note, where:editing.where, ph:editing.ph||"" }, orig);   // v2.96 PHOTOS hook: ph ("" = none)
    editing=null; save(); render(); showToast(tf("Saved — also in Regulars")); return; }
  const nm=(editing.name||"").trim(); if(!nm) return;
  const li=state.items.find(i=>itemIsReg(i, editing.origName, editing.origCat, editing.origNote));   // v2.68: and the same note
  if(li){ if(li.cat!==editing.cat) delete li.pos;
    li.name=nm; li.qty=Math.max(1,editing.qty||1); li.cat=editing.cat; catFixFollow(nm, li.cat); li.weight=editing.weight||"";
    if(editing.note!==undefined) li.note=String(editing.note||"").trim().slice(0,140);
    if(editing.where!==undefined) li.where=editing.where||"";
    markDirty(li.id); }
  feedCommit(editing.origName);   // v3.19
  /* v3.41 (the household: "when I long-press an item and Save, add it to the shopping list directly"): a Regular saved from its own
     editor also goes on the list, with what was just set — v2.65 kept it a Regular only. One already on the list is updated
     above, not added twice. */
  const toList = li ? null : (()=>{ const _o=regFind(editing.origName, editing.origCat, editing.origNote);
    return { nm, cat:editing.cat, note:String(editing.note!==undefined ? editing.note : ((_o && _o.note) || "")).trim().slice(0,140) }; })();
  saveBA();
  if(toList){ addFromRegular(toList.nm, toList.cat, toList.note); showToast(tf("“{x}” saved and added to the list", { x:cap(toList.nm) })); } }
function removeEditing(){ moveToBuyAgain([{name:editing.name,cat:editing.cat,qty:editing.qty||1,weight:editing.weight||"",sub:editing.sub||"",note:editing.note||"",where:editing.where||"",...(editing.ph?{ph:editing.ph}:{})}]);   // v2.96 PHOTOS hook: ph
  histLog("rm", editing.name); histLog("regadd", editing.name);
  state.items = state.items.filter(i=>i.id!==editing.id); editing=null; save(); render(); }
function deleteItemEditing(){ const prev=snapState(); const nm=editing.name; const ct=editing.cat; const _it0=state.items.find(i=>i.id===editing.id); const nt=_it0?(_it0.note||""):(editing.note||"");
  state.items = state.items.filter(i=>i.id!==editing.id);
  baForget(nm, ct, nt); regDrop(nm, ct, nt);   // v1.37 item 6: Delete also drops it from Regulars ("Buy again" is the keep-it button)
  histLog("del", nm); histLog("regrm", nm);
  editing=null; save(); render(); showUndo(prev, tf("{x} deleted", { x:nm })); }   // v3.17: raw — the toast is escaped where it is drawn (was esc()+…: "&" showed as "&amp;")

/* buy-again edit */
/* v2.76 (the household): a Regular keeps its own Urgent / If on sale (tags), set in its Edit item and carried onto the list
   each time it is added. Only these two flags travel; a list item's own flags never change its Regular. */
function regTags(e){ return (e && Array.isArray(e.tags)) ? e.tags.filter(k=>k==="urgent"||k==="discount") : []; }
function saveBA(){ const nm=(editing.name||"").trim(); if(!nm) return; const cat=editing.cat; const qty=Math.max(1,editing.qty||1);
  state.baTomb = state.baTomb || {};
  const _old=regFind(editing.origName, editing.origCat, editing.origNote);   // v2.56: keep its pos in the same category
  const _nt=String(editing.note!==undefined ? editing.note : ((_old && _old.note) || "")).trim().slice(0,140);
  const newK=baKey({name:nm,cat,note:_nt}), oldK=baKey({name:editing.origName,cat:editing.origCat,note:editing.origNote});   // v2.68: the note is part of the key
  state.buyAgain = state.buyAgain.filter(x=>x!==_old && baKey(x)!==newK);   // v2.68: a Regular already at the new key is merged into this one (newer fields)
  if(oldK!==newK) baForget(editing.origName, editing.origCat, editing.origNote);   // renamed or re-noted → forget the old key
  delete state.baTomb[newK];
  { const ne={name:nm,cat,qty,weight:editing.weight||"",sub:editing.sub||"",ts:Date.now()};
    if(_nt) ne.note=_nt;   // v2.57 item 9d: the Note section edits a Regular's note too
    { const w = editing.where!==undefined ? editing.where : ((_old && _old.where) || ""); if(w) ne.where=w; }   // v2.56: the fixed-shape trap; v2.76: Where to buy is edited here too
    { const tg = regTags(editing.tags!==undefined ? editing : _old); if(tg.length) ne.tags=tg; }   // v2.76: the Regular's own flags
    if(_old && _old.ph) ne.ph=_old.ph;   // v2.96 PHOTOS hook: editing a Regular keeps its photo
    if(_old && _old.cat===cat && typeof _old.pos==="number") ne.pos=_old.pos;
    state.buyAgain.unshift(ne); }
  editing=null; save(); render(); }
function removeBAfromSheet(){ baForget(editing.origName, editing.origCat, editing.origNote);
  regDrop(editing.origName, editing.origCat, editing.origNote);
  editing=null; save(); render(); }
function restoreEditingToList(){ const nm=(editing.name||"").trim()||editing.origName; const cat=editing.cat; const qty=Math.max(1,editing.qty||1);
  const _reg = regFind(editing.origName, editing.origCat, editing.origNote);   // v2.96 PHOTOS hook: editing has no ph, the stored Regular does
  regDrop(editing.origName, editing.origCat, editing.origNote);
  const ex=itemTwin(nm, cat, editing.note, {sameCat:true});
  if(!ex) putItem({name:nm, qty, cat, weight:editing.weight, sub:editing.sub, note:editing.note, where:editing.where, tags:regTags(editing), ph:_reg && _reg.ph}, {fresh:true, catFixed:true});   // v2.96 PHOTOS hook   // v3.00: note, where and the Regular's flags come too
  editing=null; save(); render(); }

/* category edit */
function moveCat(id, ni){ const cs=catList(); const i=cs.findIndex(c=>c.id===id);
  if(i<0||ni<0||ni>=cs.length) return; const [c]=cs.splice(i,1); cs.splice(ni,0,c); save(); render(); }
function saveCatEdit(){ const c=catList().find(x=>x.id===editing.id);
  if(c){ const nm=(editing.label||"").trim(); if(nm) c.label=nm; if(editing.color) c.color=editing.color;
    const em=(editing.emoji||"").trim(); if(em){ c.emoji=em; c.img=""; } else { c.img=editing.img||""; } }
  editing=null; save(); render(); }
function saveCatEditQuiet(){ const c=catList().find(x=>x.id===editing.id);
  if(c){ const nm=(editing.label||"").trim(); if(nm) c.label=nm; if(editing.color) c.color=editing.color;
    const em=(editing.emoji||"").trim(); if(em){ c.emoji=em; c.img=""; } else { c.img=editing.img||""; } } }
function moveSub(catId, subId, dir){ const c=catList().find(x=>x.id===catId); if(!c||!c.subs) return;
  const i=c.subs.findIndex(s=>s.id===subId); const ni=i+dir; if(i<0||ni<0||ni>=c.subs.length) return;
  const [s]=c.subs.splice(i,1); c.subs.splice(ni,0,s); save(); render(); }
function removeCat(id){ const cs=catList(); if(cs.length<=1){ showToast("Keep at least one category"); return; }
  const target = (id!=="others" && CAT("others")) ? "others" : cs.find(c=>c.id!==id).id;
  if(!confirm(tf("Remove this category? Its items move to “{x}”.", { x:catLabel(CAT(target)) }))) return;
  const prev=snapState(); const nm=CAT(id)?CAT(id).label:"Category";
  state.items.forEach(it=>{ if(it.cat===id){ it.cat=target; it.sub=null; } });
  state.buyAgain.forEach(e=>{ if(e.cat===id) e.cat=target; });
  state.categories = cs.filter(c=>c.id!==id);
  editing=null; save(); render(); showUndo(prev, tf("{x} removed", { x:nm })); }   // v3.17: as above
const NEW_CAT_COLORS=["#B5402B","#C98A06","#3E7C3A","#2E6FA3","#6B5CA5","#2E8C7F","#C73B5B","#8A5A2B","#5B6770","#7A6A3A","#4A6FA5"];
const PALETTE=["#B5402B","#E05A2B","#C98A06","#E0A800","#3E7C3A","#5BA84F","#2E8C7F","#2E6FA3","#4A6FA5","#6B5CA5","#9C3E8C","#C73B5B","#8A5A2B","#5B6770","#3A3A3A"];
function addCategory(){ editing={ kind:"newcat", label:"", emoji:"🛒", img:"", subs:[], iconManual:false, color: NEW_CAT_COLORS[catList().length % NEW_CAT_COLORS.length] }; render(); }
function createCategoryFromSheet(){ const name=(editing.label||"").trim(); if(!name){ showToast("Name the category"); return; }
  const cs=catList(); const color=editing.color || NEW_CAT_COLORS[cs.length % NEW_CAT_COLORS.length];
  cs.push({ id:uid(), label:name, color, emoji:(editing.img?"":(editing.emoji||"🛒")), img:editing.img||"", subs:[], custom:true });
  editing=null; save(); render(); }
// Inline category/subcategory creation shared by the item editor and smart-add. Returns the new id.
function makeCategory(name){ const nm=(name||"").trim(); if(!nm) return null; const cs=catList(); const id=uid();
  cs.push({ id, label:nm, color:NEW_CAT_COLORS[cs.length % NEW_CAT_COLORS.length], emoji:"🛒", img:"", subs:[], custom:true }); save(); return id; }
function makeSub(catId, name){ const nm=(name||"").trim(); if(!nm) return null; const c=catList().find(x=>x.id===catId); if(!c) return null;
  if(!Array.isArray(c.subs)) c.subs=[]; const id=uid(); c.subs.push({ id, label:nm }); save(); return id; }
const PIC_TAGS = { "milk.png":"milk dairy fresh egg cheese", "cross.png":"health medicine pharmacy supplement vitamin", "ramen.png":"asian noodle ramen rice", "hammer.png":"hardware tool hammer diy" };
function relevantIcons(ed){ const lab=(ed.label||"").toLowerCase().trim();
  const match=k=> lab && k.split(" ").some(w=>w===lab||lab.includes(w)||w.includes(lab));
  const out=[];
  ALL_PICS.forEach(src=>{ if(match(PIC_TAGS[src]||"")) out.push({img:src}); });
  EMOJI_LIB.forEach(x=>{ if(match(x.k)) out.push({e:x.e}); });
  return out;
}
// Built-in icon files live in img/; category .img values are stored bare (e.g. "milk.png")
// in synced/cached state, so resolve the folder only at render time. Custom uploads (data:),
// absolute URLs, and already-pathed values pass through untouched.
function assetURL(src){ return (!src || /^(data:|https?:|\/|img\/)/.test(src)) ? src : "img/"+src; }
function dispImg(src){ if(theme==="dark" && DARK_VARIANTS[src]) src=DARK_VARIANTS[src]; return assetURL(src); }
function editColor(){ if(editing.color) return editing.color;
  if(editing.kind==="cat"){ const c=CAT(editing.id); if(c&&c.color) return c.color; }
  return "#6B5CA5"; }
function iconEditorHTML(){ const col=editColor();
  return `<button class="iconbox" id="iconBox" style="background:${col};border-color:${col}">${editing.img?`<img src="${esc(dispImg(editing.img))}"/>`:`<span style="font-size:22px">${esc(editing.emoji||"🛒")}</span>`}</button>`;
}
function autoIcon(){ if(!editing || editing.iconManual) return;
  const best = relevantIcons(editing)[0];
  if(best){ if(best.img){ editing.img=best.img; editing.emoji=""; } else { editing.emoji=best.e; editing.img=""; } }
  const ib=app.querySelector("#iconBox");
  if(ib){ const col=editColor(); ib.style.background=col; ib.style.borderColor=col;
    ib.innerHTML = editing.img ? `<img src="${esc(dispImg(editing.img))}"/>` : `<span style="font-size:22px">${esc(editing.emoji||"🛒")}</span>`; } }
function cellHTML(s, col){ const sel = s.img ? editing.img===s.img : (!editing.img&&editing.emoji===s.e);
  const bc = sel?'#fff':col;
  return s.img
    ? `<button class="picopt ${sel?'sel':''}" data-pic="${esc(s.img)}" style="background:${col};border-color:${bc}"><img src="${esc(dispImg(s.img))}"/></button>`
    : `<button class="picopt ${sel?'sel':''}" data-emo="${s.e}" style="background:${col};border-color:${bc};color:#fff">${s.e}</button>`;
}
/* Row appears only when the icon is tapped. The left part is a horizontally scrollable
   window (~6 cells) through EVERY keyword-relevant picture/emoji, current selection first.
   😀 (native emoji keyboard) and ⬇ (upload) stay fixed on the right. */
function iconStripHTML(){ if(!editing.pickOpen) return ""; const col=editColor();
  const cur = editing.img ? {img:editing.img} : (editing.emoji ? {e:editing.emoji} : null);
  const rel = relevantIcons(editing).filter(x=> cur ? (x.img? x.img!==cur.img : x.e!==cur.e) : true);
  const ordered = [...(cur?[cur]:[]), ...rel];
  const cells = ordered.map(s=>cellHTML(s,col)).join("");
  const dl = `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v13M6 11l6 6 6-6M4 21h16"/></svg>`;
  const palette = editing.colorOpen ? `<div class="palette" id="palette">
      ${PALETTE.map(c=>`<button class="swatch ${col.toLowerCase()===c.toLowerCase()?'sel':''}" data-color="${c}" style="background:${c}"></button>`).join("")}
      <label class="swatch customsw"><input type="color" id="catColor" value="${col}"/></label>
    </div>` : "";
  return `<div class="pickrow">
    <div class="picscroll" id="picStrip">${cells}</div>
    <button class="picopt picfix colorbtn ${editing.colorOpen?'on':''}" id="colorBtn" aria-label="Background colour" style="--cc:${col}"></button>
    <button class="picopt picfix uploadbtn" data-act="upload" aria-label="Upload from photos or files">${dl}</button>
  </div>${palette}`;
}
function bindStrip(){
  app.querySelectorAll("#picStrip [data-pic]").forEach(b=>b.onclick=()=>{ editing.img=b.dataset.pic; editing.emoji=""; editing.iconManual=true; render(); });
  app.querySelectorAll("#picStrip [data-emo]").forEach(b=>b.onclick=()=>{ editing.emoji=b.dataset.emo; editing.img=""; editing.iconManual=true; render(); });
  const cb=app.querySelector("#colorBtn"); if(cb) cb.onclick=()=>{ editing.colorOpen=!editing.colorOpen; render(); };
  app.querySelectorAll("#palette [data-color]").forEach(b=>b.onclick=()=>{ editing.color=b.dataset.color; editing.colorOpen=false; render(); });
  const ci=app.querySelector("#catColor"); if(ci){ ci.oninput=()=>{ editing.color=ci.value; render(); }; ci.onchange=()=>{ editing.color=ci.value; render(); }; }
  const f=app.querySelector("#iconFile"), ud=app.querySelector('[data-act="upload"]');
  if(ud&&f) ud.onclick=()=>f.click();
}
function refreshStrip(){ const wrap=app.querySelector("#stripWrap"); if(wrap){ wrap.innerHTML=iconStripHTML(); bindStrip(); } }
function wireIconEditor(){
  bindStrip();
  const ib=app.querySelector("#iconBox"), ek=app.querySelector("#emojiKbd");
  if(ib) ib.onclick=()=>{ editing.pickOpen=!editing.pickOpen; render(); };
  if(ek) ek.oninput=e=>{ const chars=[...(e.target.value||"")]; const ch=chars[chars.length-1];
    if(ch){ editing.emoji=ch; editing.img=""; editing.iconManual=true; } e.target.value=""; render(); };
  const f=app.querySelector("#iconFile");
  if(f) f.onchange=()=>{ const file=f.files&&f.files[0]; if(!file) return; const r=new FileReader();
    r.onload=()=>{ const im=new Image(); im.onload=()=>{ const cv=document.createElement("canvas"); cv.width=cv.height=64;
      const ctx=cv.getContext("2d"); const sc=Math.min(64/im.width,64/im.height); const w=im.width*sc,h=im.height*sc;
      ctx.clearRect(0,0,64,64); ctx.drawImage(im,(64-w)/2,(64-h)/2,w,h);
      editing.img=cv.toDataURL("image/png"); editing.emoji=""; editing.iconManual=true; render(); };
      im.src=r.result; };
    r.readAsDataURL(file); };
}
function addSub(catId){ const c=catList().find(x=>x.id===catId); if(!c) return; if(!Array.isArray(c.subs)) c.subs=[];
  const id=uid(); c.subs.push({ id, label:"" }); pendingSubFocus=id; save(); render(); }
function removeSub(catId, subId){ const c=catList().find(x=>x.id===catId); if(!c||!c.subs) return;
  c.subs=c.subs.filter(s=>s.id!==subId);
  state.items.forEach(it=>{ if(it.cat===catId && it.sub===subId) it.sub=null; });
  save(); render(); }

function join(name){ const c=name.trim(); if(!c) return;
  const wait = !!db && _docSeen!==listCode && _freshList!==listCode;   // the list is not here yet: saving now would send an empty one. The name goes on when it arrives (subscribe)
  addMember(c); if(wait) _addMe = listCode;
  if(!localStorage.getItem(LS.me)) onbSet(o=>{ o.fresh=1; });   // v2.48 a phone giving its name for the first time is new: moments 1 and 2 are for it
  me=c; localStorage.setItem(LS.me,c); view="detail"; shopMode=false; if(!wait) save(); render(); takePendingOutside(); takePendingRecipe(); }   // first stop after joining: the list (planning) page
function toggleCat(id){ collapse.cats = collapse.cats.includes(id) ? collapse.cats.filter(x=>x!==id) : [...collapse.cats,id];
  localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); }
function toggleBA(){ collapse.ba=!collapse.ba; localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); }
/* v2.25 R26 your data. Leave: your name off this list's people, then this phone forgets the list (its cache, learning,
   history and backups); the others keep it. Empty: what is in the list goes for everyone — Regulars by tombstone and the
   purchase history by the household-wide reset, so another phone's copy cannot merge them back; its name, people,
   categories and stores stay. This phone's daily backups can still bring it back. Forget: everything this phone keeps —
   every ml_ key, the database's offline copy, the app's stored files — then a fresh start. Shared lists are not touched. */
function forgetListHere(code){ const sfx = "_" + code;
  try{ for(const k of Object.keys(localStorage)) if(k.startsWith("ml_") && k.endsWith(sfx)) localStorage.removeItem(k); }catch(e){}
  saveLists(getLists().filter(x => x.code !== code)); }
function saveSoon(ms){ return Promise.race([Promise.resolve().then(() => save()).catch(() => {}), new Promise(r => setTimeout(r, ms || 2500))]); }   // a save that offline never confirms must not hold up leaving
async function leaveList(){ if(!me) return;
  if(!confirm(tf("Leave “{x}”? Your name comes off it and this phone forgets it. The others keep the list.", { x:state.name || t("this list") }))) return;
  state.members = (state.members || []).filter(m => m !== me); shoppingClear();
  await saveSoon(2500);
  { const u = myUid(), a = (accessInfo && accessInfo.acl) || {}; if(u && Object.keys(a).some(x=>x!==u && a[x]===true)) await Promise.race([put(accessRef(), accessOff(u), true).catch(()=>{}), new Promise(r=>setTimeout(r, 2500))]); }   // off the list for good, and its place is free; the last one stays, or nobody could ever open it again
  _forgetting = true; const gone = listCode; forgetListHere(gone);
  acctWrite({ gone:{ [gone]:Date.now() } });   // v2.40: left on purpose, so the account does not bring it back
  try{ localStorage.removeItem(LS_LASTLIST); }catch(e){}
  const next = getLists()[0];
  location.href = next ? "/?list=" + encodeURIComponent(next.code) : "/"; }
function emptyList(){
  if(!confirm(tf("Empty “{x}” for everyone? Items, Regulars, the plan, prices, spending and what the app has learned all go. The name, people, categories and stores stay.", { x:state.name || t("this list") }))) return;
  if(!confirm(t("Sure? Everyone on the list loses it. Only this phone's daily backups could bring it back."))) return;
  emptyListNow(); }
function emptyListNow(quiet){   // v3.18: the emptying itself, also used by Delete my account (quiet: no redraw or toast)
  const now = Date.now();
  state.baTomb = state.baTomb || {}; (state.buyAgain || []).forEach(e => { state.baTomb[baKey(e)] = now; }); state.buyAgain = [];
  state.items = []; if(atHome()) state.plan = { days:{}, recipes:[] }; else state.planOwn = { days:{}, recipes:[] }; state.prices = {}; state.spend = []; state.clr = Object.assign({}, state.clr, { prices:now, spend:now });   /* v2.75: moved prices/spending are records — every phone drops the ones from before now. clr is written only once set, so an app on the old rules (which refuse a field they do not know) keeps saving until it is used */ state.templates = []; state.memb = {}; state.shopping = {}; state.aisle = {};
  applyPredictReset(now); state.predictReset = now;
  save(); if(quiet) return; render(); showToast("The list is empty"); }
async function forgetPhone(){
  if(!confirm(t("Forget everything on this phone? Every list, your name, your settings and the backups kept here go. The shared lists stay for the people on them — open a share link to come back."))) return;
  await forgetPhoneNow(); }
async function forgetPhoneNow(){   // v3.18: the clearing, also the last step of Delete my account
  _forgetting = true;
  try{ if(_authM && _auth && _auth.currentUser && !_auth.currentUser.isAnonymous) _authM.signOut(_auth); }catch(e){}   // v2.40: signed out, but the account keeps its lists (none marked gone)
  try{ for(const k of Object.keys(localStorage)) if(k.startsWith("ml_")) localStorage.removeItem(k); }catch(e){}
  try{ sessionStorage.clear(); }catch(e){}
  try{ if(window.caches) for(const k of await caches.keys()) await caches.delete(k); }catch(e){}
  try{ if(window.indexedDB && indexedDB.databases) for(const d of await indexedDB.databases()) if(d && d.name) indexedDB.deleteDatabase(d.name); }catch(e){}
  try{ _cardPh.clear(); if(window.indexedDB) indexedDB.deleteDatabase(CARD_DB); }catch(e){}   // v3.16: the card photos — named too, for a Safari that cannot list its databases
  setTimeout(() => { location.href = "/"; }, 400); }
/* v2.02: export what is saved in the current list as plain text, grouped by category. Weights are the
   stored text because the file is a record, not a display. */
function buildExportText(){
  const d=new Date().toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
  const cats=catList(); const known=new Set(cats.map(c=>c.id));
  const items=(state.items||[]).filter(i=>i&&String(i.name||"").trim());
  const ba=(state.buyAgain||[]).filter(i=>i&&String(i.name||"").trim());
  const line=i=>"  - "+((i.qty>1)?`${i.qty}× `:"")+(i.weight?i.weight+" ":"")+cap(i.name)+noteSuffix(i);
  const byName=(a,b)=>String(a.name).localeCompare(String(b.name),undefined,{sensitivity:"base"});
  const section=(title,list)=>{
    if(!list.length) return null;
    const groups=[];
    cats.forEach(c=>{ const g=list.filter(i=>i.cat===c.id); if(g.length) groups.push(c.label+"\n"+g.sort(byName).map(line).join("\n")); });
    const other=list.filter(i=>!known.has(i.cat)); if(other.length) groups.push("Other\n"+other.sort(byName).map(line).join("\n"));
    return `${title} (${list.length})\n\n`+groups.join("\n\n"); };
  const secs=[section("TO BUY",items.filter(i=>!i.checked)),section("IN THE CART",items.filter(i=>i.checked)),section("REGULARS",ba)].filter(Boolean);
  return `${state.name || "Market List"} — exported ${d}\n\n`+(secs.length?secs.join("\n\n"):"Nothing saved yet.")+"\n"; }
/* Share-with-a-file comes first because an iPhone home-screen app has no download folder. */
async function exportListText(){
  const txt=buildExportText(); const now=new Date(); const p=n=>String(n).padStart(2,"0");
  const base=String(state.name||"list").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"list";
  const fn=`${base}-${now.getFullYear()}-${p(now.getMonth()+1)}-${p(now.getDate())}.txt`;
  try{ const f=new File([txt], fn, {type:"text/plain"});
    if(canShare({files:[f]})){ await share({files:[f], title:fn}); return; } }
  catch(e){ if(e && e.name==="AbortError") return; }
  try{ const url=URL.createObjectURL(new Blob([txt],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a"); a.href=url; a.download=fn; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000); showToast(tf("Saved {x}", { x:fn })); }
  catch(e){ if(hasClipboard()){ try{ await copyText(txt); showToast("Copied the list as text"); }catch(_){ showToast("Could not export on this device"); } }
    else showToast("Could not export on this device"); } }
/* v3.43 (the household: cards lost): a copy of the cards as a file, and bring it back. No clipboard fallback (card numbers). */
/* v4.11 (O: "it's just a JSON, so is it also saving the picture or just the text"): what a copy holds, in numbers; a picture that is not here to be copied is said */
function cardsCopySays(){ const a = cardsGet(), p = a.filter(c => c.photo).length, lost = a.filter(c => !c.photo && cardPhKept(c.id)).length;
  return tf("cards {n}, pictures {p}", { n:a.length, p }) + (lost ? " · " + tf("pictures that can't be read: {n}", { n:lost }) : ""); }
async function cardsCopySave(){ if(!_cardPhReady || !_cardPhOk) await cardPhotosLoad();
  if(!_cardPhOk && window.indexedDB && cardsParse(localStorage.getItem("ml_cards")).some(c => c.photo === "idb")){ showToast("The cards' photos can't be read just now. Try again in a moment."); return; }   // v4.11: never a copy without them
  const all = cardsGet(); if(!all.length){ showToast("No cards to copy"); return; }
  const says = cardsCopySays(), now = new Date(), p = n => String(n).padStart(2,"0"), fn = `market-list-cards-${now.getFullYear()}-${p(now.getMonth()+1)}-${p(now.getDate())}.json`;
  const txt = JSON.stringify({ kind:"market-list-cards", v:1, at:Date.now(), cards:all.map(c => Object.assign({}, c, { photo:(c.photo && c.photo !== "idb") ? c.photo : "" })) });
  try{ const f=new File([txt], fn, {type:"application/json"});
    if(canShare({files:[f]})){ await share({files:[f], title:fn}); showToast(t("In the copy:") + " " + says); return; } }
  catch(e){ if(e && e.name==="AbortError") return; }
  try{ const url=URL.createObjectURL(new Blob([txt],{type:"application/json"}));
    const a=document.createElement("a"); a.href=url; a.download=fn; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000); showToast(t("In the copy:") + " " + says); }
  catch(e){ showToast("Could not save the copy on this device"); } }
async function cardsCopyLoad(){ const f = await pickFile({ accept:".json,application/json" }); if(!f) return;
  let o = null; try{ o = JSON.parse(await f.text()); }catch(e){}
  if(!o || o.kind !== "market-list-cards" || !Array.isArray(o.cards)){ showToast("That file isn't a copy of your cards"); return; }
  const have = cardsGet(), key = c => (String(c.name||"").trim().toLowerCase() + "|" + String(c.num||""));
  const ids = new Set(have.map(c => c.id)), keys = new Set(have.map(key)), add = []; let ph = 0;
  cardsParse(JSON.stringify(o.cards)).forEach(c => { if(typeof c.photo !== "string" || !/^data:image\//.test(c.photo)) return;   // v4.11: a card that is here without its photo gets it back
    const h = have.find(x => x.id === c.id) || have.find(x => key(x) === key(c)); if(h && !h.photo){ h.photo = c.photo; ph++; } });
  cardsParse(JSON.stringify(o.cards)).forEach(c => { if(ids.has(c.id) || keys.has(key(c))) return; ids.add(c.id); keys.add(key(c)); add.push({ id:c.id, name:String(c.name).slice(0,40), chain:c.chain||"", num:String(c.num||""), photo:(typeof c.photo==="string" && /^data:image\//.test(c.photo)) ? c.photo : "", ...(Array.isArray(c.stores) && c.stores.length ? { stores:c.stores.filter(s => typeof s === "string") } : {}) }); });
  if(!add.length && !ph){ showToast("Those cards are already on this phone"); return; }
  const all = have.concat(add).slice(0, CARD_MAX), n = all.length - have.length;
  if(!cardsPut(all)){ showToast("This phone's storage is full"); return; }
  showToast(n || !ph ? tf("{n} cards brought back", { n }) : ph === 1 ? t("1 card photo brought back") : tf("{n} card photos brought back", { n:ph })); if(ph) render(); }
/* v2.15: backups. A list is one shared document, and Undo covers one action, not a bad afternoon. "Back up" writes
   the list to a file (JSON, so it can come back); the app also keeps one copy a day for a week on this phone.
   Restoring replaces the items, the plan, the prices and the stores for everyone on the list, and adds the
   backup's Regulars back. It never removes a Regular: Regulars merge across phones (baMerge), so a removal here
   would be undone by the next phone that syncs. Undo is offered straight after. The list code is never written
   into a backup — it is the key to the list. */
const SNAP_KEEP = 7;
function listDoc(s){ return Object.assign((s.clr && typeof s.clr==="object" && Object.keys(s.clr).length) ? { clr:s.clr } : {},
  (s.feedPins && typeof s.feedPins==="object" && Object.keys(s.feedPins).length) ? { feedPins:s.feedPins } : {}, (+s.feedAt>0) ? { feedAt:Math.round(+s.feedAt) } : {},   // v3.19: only when set (the clr precedent), so a list that never pins writes what it wrote before
  { items:s.items||[], buyAgain:s.buyAgain||[], baTomb:s.baTomb||{}, stores:s.stores||[], storeMeta:s.storeMeta||{},
  members:s.members||[], categories:s.categories===undefined?null:s.categories, name:s.name||"", baMeta:s.baMeta||null, predictReset:s.predictReset||0,
  purch:s.purch||{}, plan:ownPlan(s), prices:s.prices||{}, aisle:s.aisle||{}, memb:s.memb||{}, templates:Array.isArray(s.templates)?s.templates:[], spend:Array.isArray(s.spend)?s.spend:[], looks:(s.looks && typeof s.looks==="object") ? s.looks : {}, aislemap:(s.aislemap && typeof s.aislemap==="object") ? s.aislemap : {} }); }   // v2.23: occasions are kept; who is shopping is presence, not data — never backed up
function snapKey(code){ return "ml_snap_"+code; }
function snapList(code){ try{ const a=JSON.parse(localStorage.getItem(snapKey(code))||"[]"); return Array.isArray(a)?a.filter(x=>x && x.list && x.at):[]; }catch(e){ return []; } }
var _forgetting = false;   // v2.25: set by Leave and Forget — the page going hidden as it navigates away must not write a backup of what was just forgotten. var: boot-order rule
function maybeSnapshot(){ if(_forgetting) return; try{
  if(!state || !listCode) return;
  const has=(state.items||[]).length || (state.buyAgain||[]).length || (ownPlan(state).recipes||[]).length;
  if(!has) return;
  const today=dayKey(new Date()), a=snapList(listCode);
  if(a[0] && a[0].day===today) return;
  let next=[{ day:today, at:Date.now(), v:APP_VERSION, list:JSON.parse(JSON.stringify(listDoc(state))) }, ...a].slice(0, SNAP_KEEP);
  for(;;){ try{ localStorage.setItem(snapKey(listCode), JSON.stringify(next)); break; }
    catch(e){ if(next.length<=1) break; next=next.slice(0,-1); } }   // over the storage quota: drop the oldest until it fits
}catch(e){} }
/* v2.99 (H1): a weekly backup kept beside the list in the database — lists/{code}/backups/w0…w3, the ISO week's number mod 4,
   so the last four weeks. Written once a week per phone (ml_srvbak_<code> holds the week, data not a look: in both
   APP_EXCLUDE regexes). Too big: spending, then prices, then purchase history are left out, and `left` says so. A refused
   write (rules not yet published) is only logged; it is tried again next time. Restore: Settings › Account › Backup. */
const SRVBAK_MAX = 880000;
function isoWeek(d){ const t=new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), wd=t.getUTCDay()||7;
  t.setUTCDate(t.getUTCDate()+4-wd); const y=t.getUTCFullYear(), n=Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7);
  return { key:y+"-W"+String(n).padStart(2,"0"), n }; }
var _srvBakBusy = "";   // var: boot-order rule
function maybeServerBackup(){ if(_forgetting) return; try{
  if(!configured || !listRef || !listCode || !state || _newerData || !(_auth && _auth.currentUser)) return;
  const has=(state.items||[]).length || (state.buyAgain||[]).length || (ownPlan(state).recipes||[]).length;
  if(!has) return;
  const code=listCode, wk=isoWeek(new Date()), lk="ml_srvbak_"+code;
  let done=""; try{ done=localStorage.getItem(lk)||""; }catch(e){}
  if(done===wk.key || _srvBakBusy===code) return;
  const doc=JSON.parse(JSON.stringify(listDoc(state))), left=[];
  let json=JSON.stringify(doc);
  for(const [k, empty] of [["spend", []], ["prices", {}], ["purch", {}]]){ if(json.length<=SRVBAK_MAX) break;
    doc[k]=empty; left.push(k); json=JSON.stringify(doc); }
  if(json.length>SRVBAK_MAX){ console.warn("[backup] not saved", "too-big"); return; }
  const r=ref("lists", code, "backups", "w"+(wk.n % 4)); if(!r) return;
  _srvBakBusy=code;
  Promise.resolve().then(()=>put(r, { at:Date.now(), v:APP_VERSION, by:me||"", json, left }))
    .then(()=>{ _srvBakBusy=""; try{ localStorage.setItem(lk, wk.key); }catch(e){} if(srvBak && srvBak.code===code) srvBak=null; })
    .catch(e=>{ _srvBakBusy=""; console.warn("[backup] not saved", (e && (e.code||e.message)) || "error"); });
}catch(e){} }
/* the restore side: the four slots, read once when Settings › Account › Backup shows the backups (a visible wait, 10 s at most) */
var srvBak = null;   // { code, busy, list:[…], err } — var: boot-order rule
function srvBakFetch(){ const code=listCode, c=(configured && db) ? col("lists", code, "backups") : null;
  if(!c){ srvBak={ code, err:"Couldn't look in the database." }; return; }
  srvBak={ code, busy:true };
  let off=null, done=false;
  const end=v=>{ if(done) return; done=true; try{ if(off) off(); }catch(e){} if(srvBak && srvBak.code===code){ srvBak=Object.assign({ code }, v); render(); } };
  try{ off=listenAll(c, snap=>{ const list=[];
      snap.docs.forEach(d=>{ const x=d.data()||{}; if(typeof x.json==="string" && x.at) list.push({ at:+x.at, v:String(x.v||""), by:String(x.by||""), json:x.json, left:Array.isArray(x.left)?x.left:[] }); });
      list.sort((a,b)=>b.at-a.at); end({ list }); },
    ()=>end({ err:"Couldn't look in the database." })); }
  catch(e){ end({ err:"Couldn't look in the database." }); return; }
  setTimeout(()=>end({ err:"Couldn't look in the database." }), 10000); }
/* v3.74 (the household: "a long list … can we maybe fold it up"): the rows of Restore › From online; the row itself says how many there are, or why there are none */
function srvBakVal(){ const b = srvBak && srvBak.code===listCode ? srvBak : null, n = ((b && b.list)||[]).length;
  return !b || b.busy ? t("Looking…") : b.err ? t("Not reached") : !n ? t("None yet") : n===1 ? t("1 weekly backup") : tf("{n} weekly backups", { n }); }
function srvBakHTML(){
  if(!srvBak || srvBak.code!==listCode){ setTimeout(()=>{ if(!srvBak || srvBak.code!==listCode){ srvBakFetch(); render(); } }, 0); return ""; }
  if(srvBak.busy) return `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${t("Looking for backups in the database…")}</div>`;
  if(srvBak.err) return `<div class="rpterr" role="alert">${esc(t(srvBak.err))} <button class="linkbtn" id="srvAgain">${t("Try again")}</button></div>`;
  const a=srvBak.list||[];
  if(!a.length) return `<div class="snapnote">${t("No backup in the database yet — one is kept each week.")}</div>`;
  return a.map((s,i)=>{ const d=new Date(s.at).toLocaleDateString(dateLoc(),{weekday:"short",day:"numeric",month:"short"});
    const bits=[esc(d)]; if(s.by) bits.push(esc(tf("by {x}", { x:s.by }))); if(s.v) bits.push(esc(s.v));
    if(s.left.length) bits.push(esc(tf("without {x}", { x:s.left.join(", ") })));
    return `<div class="snaprow"><span>${bits.join(" · ")}</span><button class="storechip" data-srvrestore="${i}">${t("Restore")}</button></div>`; }).join(""); }
/* v2.57 item 4: move this list to the thirteen categories, asked for by the household, per list, from Settings › Lists & sharing.
   This is the ONE deliberate exception to "nothing stored is ever re-categorised" (v2.33): the person asks for it, for this list,
   and a backup is written first (even if one was taken today). Categories the household made stay, before Others. */
/* a backup written now, even if one was taken today (v2.57 switchToCats13, v2.58 maybeMigrate) */
function forceSnapshot(){
  try{ let next=[{ day:dayKey(new Date()), at:Date.now(), v:APP_VERSION, list:JSON.parse(JSON.stringify(listDoc(state))) }, ...snapList(listCode)].slice(0, SNAP_KEEP);
    for(;;){ try{ localStorage.setItem(snapKey(listCode), JSON.stringify(next)); break; }
      catch(e){ if(next.length<=1) break; next=next.slice(0,-1); } } }catch(e){} }
function switchToCats13(){
  if(!state || !listCode) return;
  forceSnapshot();
  const old = Array.isArray(state.categories) ? state.categories : [];
  const custom = old.filter(c=>!DEFAULT_CATS.some(d=>d.id===c.id) && !CATS13.some(d=>d.id===c.id));
  const oldMeat = old.find(c=>c.id==="meat");
  const fresh = CATS13.map(c=>({id:c.id,label:c.label,color:c.color,emoji:c.emoji,
    subs: c.id==="meat" ? ((oldMeat && Array.isArray(oldMeat.subs) && oldMeat.subs.length) ? oldMeat.subs.map(s=>({...s})) : MEAT_DEFAULT_SUBS.map(s=>({...s}))) : [] }));
  const oi = fresh.findIndex(c=>c.id==="others");
  if(oi>=0) fresh.splice(oi, 0, ...custom); else fresh.push(...custom);
  state.categories = fresh;
  const now = Date.now(), nine = new Set(DEFAULT_CATS.map(d=>d.id));
  (state.items||[]).forEach(i=>{ if(i && nine.has(i.cat)){ const c=newCat(i.cat, i.name); if(c!==i.cat){ i.cat=c; i.ts=now; markDirty(i.id); } } });
  /* v2.96: a Regular's key includes its category, so moving it re-keys it — the old key is marked gone (baForget), or its record
     on the server comes back as a second copy in a category the list no longer has (the household's 79 under Others) */
  (state.buyAgain||[]).forEach(b=>{ if(b && nine.has(b.cat)){ const c=newCat(b.cat, b.name); if(c!==b.cat){ baForget(b.name, b.cat, b.note); b.cat=c; b.ts=now; } } });
  ensureCats(); save(); render();
  showToast(t("This list now uses the new categories"));
}
/* v2.96 (the household: "79 items in Others and I can't delete any of them"): Regulars whose category this list does not have
   (left over from the move to the thirteen categories) are shown under Others. On the household's tap: each goes where the shop
   shelves it (newCat); one that already exists there (same name and note) is a leftover copy and is removed. A backup first. */
function oldRegulars(){ const ids=new Set(catList().map(c=>c.id)); return (state.buyAgain||[]).filter(b=>b && !ids.has(b.cat)); }
function sortOldRegulars(){ const old=oldRegulars(); if(!old.length) return;
  forceSnapshot();
  const ids=new Set(catList().map(c=>c.id)), now=Date.now(); let dup=0, moved=0;
  for(const b of old){ let nc=newCat(b.cat, b.name); if(!ids.has(nc)) nc=catShown(nc);
    const twin=state.buyAgain.find(x=>x!==b && String(x.name||"").toLowerCase()===String(b.name||"").toLowerCase() && x.cat===nc && noteKey(x.note)===noteKey(b.note));
    baForget(b.name, b.cat, b.note);
    if(twin){ if(!twin.where && b.where) twin.where=b.where; if(!twin.ph && b.ph) twin.ph=b.ph;
      state.buyAgain=state.buyAgain.filter(x=>x!==b); dup++; }
    else { b.cat=nc; b.ts=now; moved++; } }
  save(); render();
  showToast(tf("Sorted: {d} leftover copies removed, {m} moved to their category", { d:dup, m:moved })); }
function backupFileName(){ const now=new Date(), p=n=>String(n).padStart(2,"0");
  const base=String(state.name||"list").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"list";
  return `${base}-backup-${now.getFullYear()}-${p(now.getMonth()+1)}-${p(now.getDate())}.json`; }
async function backupToFile(){
  const txt=JSON.stringify({ app:"Market List", kind:"list-backup", format:1, appVersion:APP_VERSION, savedAt:new Date().toISOString(), list:listDoc(state) });
  const fn=backupFileName();
  try{ const f=new File([txt], fn, {type:"application/json"});
    if(canShare({files:[f]})){ await share({files:[f], title:fn}); return; } }
  catch(e){ if(e && e.name==="AbortError") return; }
  try{ const url=URL.createObjectURL(new Blob([txt],{type:"application/json"}));
    const a=document.createElement("a"); a.href=url; a.download=fn; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000); showToast(tf("Saved {x}", { x:fn })); }
  catch(e){ showToast("Could not save a backup on this device"); } }
/* the picker is attached to the page before it opens: iOS skips "change" on a detached file input (v2.11) */
function restorePick(){ pickFile({ accept:".json,application/json,text/plain" }).then(file=>{ if(!file) return;
    file.text().then(txt=>{ let d=null; try{ d=JSON.parse(txt); }catch(e){}
      if(!d || d.kind!=="list-backup" || !d.list || typeof d.list!=="object"){ showToast("That file isn't a Market List backup"); return; }
      const when=d.savedAt ? new Date(d.savedAt) : null;
      rst={ list:d.list, label:(when && !isNaN(when.getTime())) ? tf("The backup file from {x}", { x:when.toLocaleDateString(dateLoc(),{weekday:"long",day:"numeric",month:"long"}) }) : t("The backup file") }; render(); })
    .catch(()=>showToast("Couldn't read that file")); }); }
function restoreList(list, label){
  const prev=JSON.parse(JSON.stringify(state));
  const P=(list.plan && typeof list.plan==="object") ? list.plan : null;
  state.items = Array.isArray(list.items) ? list.items : [];
  if(P) state[atHome() ? "plan" : "planOwn"] = { days:P.days||{}, recipes:P.recipes||[], saved:Array.isArray(P.saved)?P.saved:[], ...(Array.isArray(P.cols)?{ cols:P.cols }:{}) };
  if(list.prices && typeof list.prices==="object") state.prices = list.prices; if(list.memb && typeof list.memb==="object") state.memb = list.memb; if(Array.isArray(list.templates)) state.templates = list.templates; if(Array.isArray(list.spend)) state.spend = list.spend; if(list.looks && typeof list.looks==="object") state.looks = list.looks; if(list.aislemap && typeof list.aislemap==="object") state.aislemap = list.aislemap; if(list.feedPins && typeof list.feedPins==="object") state.feedPins = list.feedPins; if(+list.feedAt>0) state.feedAt = +list.feedAt;   // v3.19
  if(Array.isArray(list.stores)) state.stores = list.stores;
  if(list.storeMeta && typeof list.storeMeta==="object") state.storeMeta = list.storeMeta;
  if(list.categories!==undefined) state.categories = list.categories;
  const have=new Set((state.buyAgain||[]).map(b=>String(b&&b.name||"").toLowerCase()));
  state.buyAgain = state.buyAgain || [];
  (Array.isArray(list.buyAgain)?list.buyAgain:[]).forEach(b=>{ const k=String(b&&b.name||"").toLowerCase();
    if(k && !have.has(k)){ have.add(k); state.buyAgain.push(Object.assign({}, b, { ts:Date.now() })); } });
  save(); showUndo(prev, tf("Restored from {x}", { x:label.charAt(0).toLowerCase()+label.slice(1) })); }
/* v2.30 (item 13): say when backups happen. maybeSnapshot runs when the app goes to the background (visibilitychange → hidden), at most once a day, and keeps the last SNAP_KEEP. */
const SNAP_WHEN = "The app keeps one a day — taken the first time you leave the app each day — for the last seven days, on this phone only.";
function snapsVal(){ const n=snapList(listCode).length; return !n ? t("None yet") : n===1 ? t("1 daily backup") : tf("{n} daily backups", { n }); }
/* v3.75: what the Restore row says while it is folded: when this phone last kept a copy */
function snapLastVal(){ const a=snapList(listCode); if(!a.length) return ""; const at=new Date(a[0].at), day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(), n=Math.round((day(new Date())-day(at))/864e5);
  return n<=0 ? t("Last backup: today") : n===1 ? t("Last backup: yesterday") : tf("Last backup: {d}", { d:esc(at.toLocaleDateString(dateLoc(),{day:"numeric",month:"short"})) }); }
function snapsHTML(){ const a=snapList(listCode);
  if(!a.length) return `<div class="snapnote">${t("Backups on this phone: none yet.")}</div>`;
  return a.map((s,i)=>{ const L=s.list||{}, n=(L.items||[]).length, m=(L.buyAgain||[]).length;
    const d=new Date(s.at).toLocaleDateString(dateLoc(),{weekday:"short",day:"numeric",month:"short"});
    return `<div class="snaprow"><span>${esc(d)} · ${n===1?tf("{n} item",{ n }):tf("{n} items",{ n })} · ${m===1?tf("{n} regular",{ n:m }):tf("{n} regulars",{ n:m })}</span><button class="storechip" data-snaprestore="${i}">${t("Restore")}</button></div>`; }).join(""); }
/* when the backups on this phone are taken: under them */
function snapWhenHTML(){ const a=snapList(listCode); return `<div class="snapnote">${t(SNAP_WHEN)}${a.length ? ` ${t("The newest was taken")} ${esc(new Date(a[0].at).toLocaleString(dateLoc(),{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}))}.` : ""}</div>`; }
function rstSheet(){ const L=rst.list||{}, n=(L.items||[]).length, m=(L.buyAgain||[]).length, r=((L.plan&&L.plan.recipes)||[]).length;
  return `<div class="sheet-bg kbpin" id="rstBg"><div class="sheet" id="rstSheet">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Restore this list?")}</div>
    <div class="rcnote">${esc(rst.label)}: ${n===1?tf("{n} item",{ n }):tf("{n} items",{ n })}, ${m===1?tf("{n} regular",{ n:m }):tf("{n} regulars",{ n:m })}, ${r===1?tf("{n} recipe",{ n:r }):tf("{n} recipes",{ n:r })}.</div>
    <div class="rcnote">${t("This replaces the list's items, plan and prices for everyone on it. Regulars in the backup are added back; none are removed. You can undo straight after.")}</div>
    <div class="ppedbtns"><button class="optaction" id="rstCancel">${t("Cancel")}</button><button class="newlist" id="rstGo">${t("Restore")}</button></div>
  </div></div>`; }
function wireRstSheet(){ if(!rst) return;
  const close=()=>{ rst=null; render(); };
  const bg=app.querySelector("#rstBg"); if(bg) bg.onclick=e=>{ if(e.target===bg) close(); };
  const c=app.querySelector("#rstCancel"); if(c) c.onclick=close;
  const g=app.querySelector("#rstGo"); if(g) g.onclick=()=>{ const L=rst.list, label=rst.label; rst=null; restoreList(L, label); }; }
/* v2.15: put the app on the Home Screen. In Safari it is a website: it does not open full screen, the service
   worker is all that stands between it and no signal, and Safari can clear its data after weeks without use.
   Installed, none of that applies. iPhone Safari has no install prompt, so a one-time card says how; where the
   browser offers a prompt (Android, desktop Chrome) the card's button opens it. Hidden for good once dismissed. */
let _bip=null;
window.addEventListener("beforeinstallprompt", e=>{ e.preventDefault(); _bip=e; try{ render(); }catch(_){} });
function isIOSDevice(){ const ua=navigator.userAgent||""; return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints>1); }
function installHintOn(){ try{ if(localStorage.getItem("ml_installhint")==="1") return false; }catch(e){ return false; }
  const standalone = navigator.standalone===true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  if(standalone) return false;
  return !!_bip || (isIOSDevice() && navigator.standalone===false); }
function installCardHTML(){ if(!installHintOn()) return "";
  const ios=!_bip;
  return `<div class="installcard" id="installCard" role="note">
    <div class="ic-t">${t("Put Market List on your Home Screen")}</div>
    <div class="ic-b">${ios ? tf("Tap {s} <b>Share</b>, then <b>Add to Home Screen</b>.", { s:SHARE_SVG(15) }) : t("Install it as an app.")} ${t("It opens full screen, works without signal and keeps your settings.")}</div>
    <div class="ic-btns">${ios ? "" : `<button class="newlist" id="installGo">${t("Install")}</button>`}<button class="optaction" id="installDone">${ios ? t("Got it") : t("Not now")}</button></div>
  </div>`; }
function installDismiss(){ try{ localStorage.setItem("ml_installhint","1"); }catch(e){} render(); }
/* v2.10: the list to another app, from the Shop page — what is still to buy, grouped by category, as
   plain text the other app can show (Notes, WhatsApp, Messages). The full export stays in Settings. */
function buildShareText(){ const cats=catList(), known=new Set(cats.map(c=>c.id));
  const items=(state.items||[]).filter(i=>i && !i.checked && String(i.name||"").trim());
  const line=i=>"• "+((i.qty>1)?`${i.qty}× `:"")+(i.weight?i.weight+" ":"")+cap(i.name)+noteSuffix(i);
  const groups=[]; cats.forEach(c=>{ const g=items.filter(i=>i.cat===c.id); if(g.length) groups.push(c.label+"\n"+g.map(line).join("\n")); });
  const other=items.filter(i=>!known.has(i.cat)); if(other.length) groups.push("Other\n"+other.map(line).join("\n"));
  return `${state.name||"Shopping list"} — ${items.length} to buy\n\n`+(groups.length?groups.join("\n\n"):"Nothing to buy.")+"\n"; }
async function shareListText(){ const text=buildShareText();
  try{ if(hasShare()){ await share({ title: state.name||"Shopping list", text }); return; } }
  catch(e){ if(e && e.name==="AbortError") return; }
  try{ if(hasClipboard()){ await copyText(text); showToast("Copied the list — paste it into any app"); return; } }catch(e){}
  showToast("Could not share on this device"); }

/* ---- voice input (Web Speech API) ---- */
function grow(el){ if(!el) return; el.style.height="auto";
  /* v1.40 item 1: the +4px breathing room is what pushed the sheet's search bar to 55px when it must
     match the shop page's 47px pill. The search bar has its own padding already, so size it to the
     content exactly; every other growable field keeps the fudge. */
  const pad = (el.id==="mainInput") ? 0 : 4;
  el.style.height=Math.min(el.scrollHeight+pad,180)+"px";
  /* v1.40 item 1: syncZoomHeight() is a whole-page geometry pass — it re-measures the nav, the bars
     and re-pins the add sheet. Running it on every keystroke while the add sheet is open is what made
     typing and scrolling feel jerky and nudged the sheet around. The sheet pins itself; skip it. */
  if(addOpen && el.id==="mainInput") return;
  syncZoomHeight(); }
/* v1.10 bottom-first add sheet — Regulars (due-soon restock + Buy-again) and a built-in
   catalog, one-tap add, live-filtered by whatever is typed. Replaces the old top add bar. */
const SEARCH_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>';
/* v1.58 item 1: the three item flags get drawn marks instead of emoji. Emoji are still the app's
   visual language for CATEGORIES and items — these are status marks, which is a different job: they
   have to read at 13px next to a name, sit on a coloured tile, and take the tile's own text colour.
   `currentColor` is the whole point; an emoji cannot do any of that. Inline, so nothing is fetched. */
const FLAG_STAR_SVG = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>`;
/* a tag with a % in it — "only if it is on offer" */
/* v1.59 item 1: the % now fills the tag rather than hiding in a corner of it. The first version kept
   the tag's own detail — the little punch hole, a thin outline, a small % beside it — and at the size
   this actually renders (about 13px on a tile) all of that collapses into a grey smudge. The tag is
   only there to say "price"; the % is the information, so it gets the height. */
/* v1.61 item 1: the tag lies flat instead of standing on its 45° corner. Diagonally, the widest
   straight run inside the outline is the diagonal itself, so the % had to sit ON it and shrink to
   fit between the two edges. Horizontal, the body is a clear ~11×8 box and the % gets all of it —
   which is the whole reason the mark exists. The point and its hole move to the left so the % has
   the wide end to itself. */
/* v1.62 item 1: the % is now the same height as the text it sits beside. In a 24-square viewBox the
   symbol could only ever be a fraction of the icon's height; the box is 28×20 instead, with the %
   spanning 12 of those 20 units, so at 1.25em of icon the symbol lands at ~0.75em — a digit's
   height. The tag is sized around the symbol rather than the other way round. */
const FLAG_TAG_SVG = `<svg viewBox="0 0 28 20" height="1em" width="1.4em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M25.6 2.4H11.2c-.44 0-.86.17-1.17.47l-6.6 6.4a1.05 1.05 0 000 1.46l6.6 6.4c.31.3.73.47 1.17.47h14.4A1.4 1.4 0 0027 16.2V3.8a1.4 1.4 0 00-1.4-1.4z"/><path d="M13.6 15.4l8-10.8" stroke-width="1.8"/><circle cx="15.3" cy="6.9" r="2.1"/><circle cx="19.9" cy="13.1" r="2.1"/></svg>`;
/* the plainest clock that still reads as one: a ring and two hands, no ticks, no bezel */
const FLAG_CLOCK_SVG = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.3 2"/></svg>`;
const FLAG_ICON = { urgent:FLAG_STAR_SVG, discount:FLAG_TAG_SVG, convenient:FLAG_CLOCK_SVG };
/* v2.00 item 5: the same rule v1.58 set above, applied to the interface chrome this time — "emoji are
   still the app's visual language for CATEGORIES and items — these are status marks, which is a
   different job". A link, a globe, a clipboard and a broom are not content; they are buttons, and as
   emoji they rendered in cyan, blue and solid black, the only saturated non-brand colour anywhere on
   a forest-ink/sage/burnt-orange screen. Drawn marks take `currentColor`, so they are whatever the
   button they sit in is. Inline, so nothing is fetched. Category and food emoji are untouched.
   v2.04: at the household's request, categories and items are drawn too (Settings › Icon style); emoji remain the fallback and the opt-out. */
const ICO = (d,sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LINK_SVG   = sz => ICO('<path d="M10 13.5a4 4 0 006 .5l2.5-2.5a4.2 4.2 0 00-6-6L11 7"/><path d="M14 10.5a4 4 0 00-6-.5L5.5 12.5a4.2 4.2 0 006 6L13 17"/>', sz);
const CAMERA_SVG = sz => ICO('<path d="M3 8.5h3.2l1.6-2.4h8.4l1.6 2.4H21v11H3z"/><circle cx="12" cy="13.6" r="3.4"/>', sz);
const PASTE_SVG  = sz => ICO('<path d="M9 4.5H7a2 2 0 00-2 2V19a2 2 0 002 2h10a2 2 0 002-2V6.5a2 2 0 00-2-2h-2"/><rect x="9" y="2.8" width="6" height="3.6" rx="1.2"/>', sz);
const GLOBE_SVG  = sz => ICO('<circle cx="12" cy="12" r="8.6"/><path d="M3.6 12h16.8"/><path d="M12 3.4a13 13 0 010 17.2a13 13 0 010-17.2z"/>', sz);
const HOME_SVG    = sz => ICO('<path d="M4 11.5L12 4l8 7.5"/><path d="M6.5 9.5V20h11V9.5"/><path d="M10 20v-5.5h4V20"/>', sz);
const PIN_SVG     = sz => ICO('<path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0113 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>', sz);
const FLASK_SVG   = sz => ICO('<path d="M9.5 3.5h5"/><path d="M10.5 3.5v5.2L5.3 18a1.8 1.8 0 001.6 2.5h10.2a1.8 1.8 0 001.6-2.5l-5.2-9.3V3.5"/><path d="M7.6 14.5h8.8"/>', sz);
/* v2.70: the Edit item sheet's Delete and the note entry — line-drawn in currentColor, stroke 1.8 */
const TRASH_SVG   = sz => ICO('<path d="M4 6.5h16"/><path d="M9.5 6.5V4.5h5v2"/><path d="M6.2 6.5l.9 13a1.6 1.6 0 001.6 1.5h6.6a1.6 1.6 0 001.6-1.5l.9-13"/><path d="M10 10.5v6.5M14 10.5v6.5"/>', sz).replace('stroke-width="2.2"','stroke-width="1.8"');
const PENCIL_SVG  = sz => ICO('<path d="M4 20l1-4.2L15.6 5.2a2 2 0 012.8 0l.4.4a2 2 0 010 2.8L8.2 19 4 20z"/><path d="M13.8 7l3.2 3.2"/>', sz).replace('stroke-width="2.2"','stroke-width="1.8"');
const BIN_SVG     = sz => ICO('<path d="M4.5 6.5h15"/><path d="M9.5 6.5V4.2h5v2.3"/><path d="M6.5 6.5l1 13.3h9l1-13.3"/><path d="M10.2 10v6.6M13.8 10v6.6"/>', sz);
/* v3.72: Settings' own */
const PALETTE_SVG = sz => ICO('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.6-2.2-.5-1.5.3-2.8 1.9-2.8h2a3 3 0 0 0 3-3c0-5-3.900-9-8.500-9z"/><path d="M8 10h.01M12 7.5h.01M16 10h.01M7.500 14h.01"/>', sz);
const CART2_SVG   = sz => ICO('<path d="M3 4h2l2.500 11h10l2-8H6"/><path d="M9 19.500h.01M16.500 19.500h.01"/>', sz);
const CALP_SVG    = sz => ICO('<path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4M12 13v4M10 15h4"/>', sz);
const HELP_SVG    = sz => ICO('<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.400c-.7.3-1 .8-1 1.600M12 16.500h.01"/>', sz);
const ME_SVG      = sz => ICO('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4 3.500-6 7.500-6s6.900 2 7.500 6"/>', sz);
const STAR_SVG    = sz => ICO('<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>', sz);
const LOCK_SVG    = sz => ICO('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3"/>', sz);   // v3.48: an extra not on this phone
/* v2.13: Send feedback (then Report a problem) — a speech bubble with an exclamation mark, for the top banner's right-hand button */
const REPORT_SVG  = sz => ICO('<path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4.5 3.5v-3.5H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/><path d="M12 8.2v3.8"/><path d="M12 15h.01"/>', sz);
/* v2.56: a microphone, a picture, and the empty basket (the Others category's drawn mark, shown large) */
/* v2.67: the iOS keyboard's dictation key, so the dictation sheet points at the very mark the person must tap */
const KBD_MIC_SVG = sz => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text)"><path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3z"/><path d="M6 11a6 6 0 0 0 12 0"/><path d="M12 17v3.5"/><path d="M8.5 20.5h7"/></svg>`;
const MIC_SVG     = sz => ICO('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0"/><path d="M12 17.5V21"/>', sz);
const FILE_SVG    = sz => ICO('<path d="M6 2.500h8l5 5v14H6z"/><path d="M14 2.500v5h5"/>', sz);
const IMAGE_SVG   = sz => ICO('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.7"/><path d="M20.5 15.5l-5-5-9 9"/>', sz);
/* v2.57: the household picked option B for the empty list — the supermarket hand basket (two handles, slots), drawn in the
   item drawings' style: back lines, a front shape filled with --illbg, detail lines. Only the empty list uses it. */
const BASKET_SVG  = `<svg class="emptybasket" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20Q12.5 9 19.5 9.5M37 20Q35.5 9 28.5 9.5M19 9.5h10"/><path d="M6.5 20h35l-3.8 18.6a2.5 2.5 0 0 1-2.5 2H12.8a2.5 2.5 0 0 1-2.5-2z"/><path d="M15 26v8.5M20 26v9M25 26v9M30 26v9M35 26v8.5M6.5 20h35"/></svg>`;
const MENU_SVG    = sz => ICO('<circle cx="5.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor"/>', sz);   // v2.30 the Shop page's menu
const CARD_SVG    = sz => ICO('<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="M3 9.5h18"/><path d="M6.5 14.5h4"/>', sz);   // v2.31 a membership card
const RECEIPT_SVG = sz => ICO('<path d="M6 2.5h12v19l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M9 7.5h6M9 11h6M9 14.5h3.5"/>', sz);   // v3.39 a till receipt: torn bottom, printed lines
const SHARE_SVG   = sz => ICO('<path d="M12 3.5v11"/><path d="M8 7.2l4-3.7 4 3.7"/><path d="M8.5 10.5H6.5a1.5 1.5 0 0 0-1.5 1.5v7a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-2"/>', sz);
const NOTE_SVG   = sz => ICO('<circle cx="8" cy="17.5" r="3"/><path d="M11 17.5V4.6l8-1.6v11"/><circle cx="16" cy="14" r="3"/>', sz);
const BACKTO_SVG = sz => ICO('<path d="M9 5.5L4.5 10 9 14.5"/><path d="M4.5 10H14a5 5 0 010 10h-3.5"/>', sz);   // v3.74 back to how it was
const SAVE_SVG   = sz => ICO('<path d="M12 3.6v10.2"/><path d="M8 10l4 4 4-4"/><path d="M4.5 16v3.4h15V16"/>', sz);
const BROOM_SVG  = sz => ICO('<circle cx="12" cy="12" r="8.6"/><path d="M9 9l6 6M15 9l-6 6"/>', sz);
const DICT_HIDE = new Set(["strawberr","blueberr","raspberr","berry","brocollini","choysum","chili","yogurt"]);   // matching stems / dupes, not for display
/* v1.12 per-item emoji — first keyword match wins (multi-word/specific terms first), else the
   item's category emoji. Pure lookup, offline. */
const EMOJI_HINTS = [
  ["paper towel","🧻"],["kitchen towel","🧻"],["toilet","🧻"],["ice cream","🍦"],["bok choy","🥬"],["spring onion","🧅"],["peanut butter","🥜"],
  ["chicken","🍗"],["beef","🥩"],["steak","🥩"],["lamb","🥩"],["pork","🥓"],["bacon","🥓"],["sausage","🌭"],["ham","🥓"],["turkey","🍗"],["duck","🍗"],
  ["salmon","🐟"],["tuna","🐟"],["fish","🐟"],["prawn","🦐"],["shrimp","🦐"],["crab","🦀"],["squid","🦑"],["lobster","🦞"],
  ["milk","🥛"],["egg","🥚"],["cheese","🧀"],["butter","🧈"],["yoghurt","🥛"],["yogurt","🥛"],["cream","🥛"],["bread","🍞"],["croissant","🥐"],["bagel","🥯"],["baguette","🥖"],
  ["banana","🍌"],["apple","🍎"],["orange","🍊"],["lemon","🍋"],["lime","🍋"],["grape","🍇"],["strawberr","🍓"],["berr","🫐"],["mango","🥭"],["melon","🍈"],["watermelon","🍉"],
  ["peach","🍑"],["pear","🍐"],["pineapple","🍍"],["kiwi","🥝"],["cherry","🍒"],["coconut","🥥"],["avocado","🥑"],
  ["tomato","🍅"],["carrot","🥕"],["potato","🥔"],["onion","🧅"],["garlic","🧄"],["broccoli","🥦"],["broccolini","🥦"],["corn","🌽"],["mushroom","🍄"],
  ["capsicum","🫑"],["chilli","🌶️"],["cucumber","🥒"],["zucchini","🥒"],["eggplant","🍆"],["lettuce","🥬"],["spinach","🥬"],["cabbage","🥬"],["kale","🥬"],["ginger","🫚"],
  ["rice","🍚"],["pasta","🍝"],["spaghetti","🍝"],["noodle","🍜"],["ramen","🍜"],["udon","🍜"],["tofu","🍥"],["kimchi","🥬"],["seaweed","🌿"],["nori","🌿"],
  ["coffee","☕"],["tea","🍵"],["beer","🍺"],["wine","🍷"],["juice","🧃"],["water","💧"],
  ["chocolate","🍫"],["cookie","🍪"],["biscuit","🍪"],["honey","🍯"],["salt","🧂"],["sugar","🧂"],["flour","🌾"],["oats","🌾"],["cereal","🥣"],["oil","🫒"],["popcorn","🍿"],["pizza","🍕"],
  ["soap","🧼"],["shampoo","🧴"],["conditioner","🧴"],["detergent","🧴"],["sponge","🧽"],["toothpaste","🪥"],["toothbrush","🪥"],["vitamin","💊"],["medicine","💊"],["panadol","💊"],["sunscreen","🧴"],["battery","🔋"],["tissue","🤧"]
];
/* v2.04: which icons the app draws. "drawn" (default) = line drawings; "emoji" = the old emoji. A LOOK,
   like ml_emoji_cat / ml_emoji_item, so it is deliberately NOT in APP_EXCLUDE — an appearance slot carries it. */
function iconStyle(){ try{ return localStorage.getItem("ml_icons")==="emoji" ? "emoji" : "drawn"; }catch(e){ return "drawn"; } }
function setIconStyle(v){ try{ localStorage.setItem("ml_icons", v==="emoji"?"emoji":"drawn"); }catch(e){} render(); }
const CAT_IDS = new Set(["meat","fruit","vegetable","fresh","bulk","health","asian","alcohol","others","bakery","deli","dairy","pantry","snacks","frozen","household","liquor"]);   // v2.33 + the thirteen's
/* v2.34 (the household's item 4): "nail" and "nails" are one thing, so one drawing. A name is looked up as written, then
   in its singular and plural forms — exact names first for every form, then the hints — so a plural never falls through to
   a hint the singular does not meet ("nails" once matched the screw hint while "nail" matched nothing). */
function drawForms(n){ const out=[n], w=n.split(" "), last=w.pop()||"", pre=w.length ? w.join(" ")+" " : "";
  const sing = /ies$/.test(last) ? last.slice(0,-3)+"y" : /(ch|sh|ss|x|z)es$/.test(last) ? last.slice(0,-2) : /oes$/.test(last) ? last.slice(0,-2) : (/s$/.test(last) && !/ss$/.test(last)) ? last.slice(0,-1) : "";
  if(sing && sing.length>2) out.push(pre+sing);
  if(!/s$/.test(last)) out.push(pre+last+"s", pre+last+"es");
  return out; }
function drawKey(name){ const n=String(name||"").trim().toLowerCase(); if(!n) return null;
  const fs=drawForms(n);
  for(const f of fs) if(DRAW_EXACT[f]) return DRAW_EXACT[f];
  for(const f of fs) for(const [k,v] of DRAW_HINTS){ if(f.includes(k)) return v; }
  return null; }
function illSVG(key){ const d=DRAWN[key]; if(!d) return "";
  return `<svg class="ill" viewBox="0 0 48 48" aria-hidden="true"><path class="ib" d="${d.back}"/><path class="if" d="${d.front}"/><path class="id" d="${d.detail}"/></svg>`; }
function catMarkSVG(id){ return CATMARK[id] ? `<svg class="cmark" viewBox="0 0 24 24" aria-hidden="true"><path d="${CATMARK[id]}"/></svg>` : ""; }
/* For DISPLAY only — returns markup. Anything that STORES an icon (a plan entry's emoji) keeps calling
   itemEmoji(), so no SVG ever reaches the database. */
function itemIcon(name, cat){
  if(!itemEmojiOn()) return "";
  if(iconStyle()==="drawn"){ const k=drawKey(name); if(k) return illSVG(k);
    /* v2.56 item 7: text the app cannot place at all (no drawing, no category from the dictionary) gets the drawn basket;
       a name with no drawing but a known category keeps that category's mark, so tofu still shows Asian */
    const c=CAT(cat); if(c && c.id!=="others" && !CAT_IDS.has(c.id)) return itemEmoji(name, cat);   // a household-made category keeps its emoji (v2.04)
    const kc = (c && c.id!=="others") ? c.id : guessCat(name);
    return (kc && kc!=="others" && CATMARK[kc]) ? catMarkSVG(kc) : catMarkSVG("others"); }
  return itemEmoji(name, cat); }
function itemEmoji(name, cat){ if(!itemEmojiOn()) return "";
  const n=(name||"").toLowerCase();
  for(const [k,e] of EMOJI_HINTS){ if(n.includes(k)) return e; }
  const c=CAT(cat); return (c && c.emoji && !c.img) ? c.emoji : ""; }
function addFrag(){ const v=draftMain||""; const i=Math.max(v.lastIndexOf(","), v.lastIndexOf("\n")); return v.slice(i+1).trim(); }
// v1.31 item 2: gather search matches (due → regulars → catalogue), deduped, for literal shop-pill rendering.
function addMatches(f){
  const onList=(name,cat)=> state.items.find(i=>!i.checked && i.name.toLowerCase()===String(name).toLowerCase() && (cat==null||i.cat===cat||i.cat===newCat(cat, name)));   // v3.01: a thirteen-list shelves it under newCat
  const out=[], seen=new Set();
  const onSeen=new Set();
  /* v2.68: a Regular's note is part of its key. v2.90 (the household: "Tofu appears twice"): a result on the list shows that
     item's note, and one list item gives one tile however many sources (a Regular, the dictionary, a prediction) match it */
  const push=(m)=>{ if(m.onId){ if(onSeen.has(m.onId)) return; onSeen.add(m.onId);
      const it=state.items.find(i=>i.id===m.onId); if(it && !m.note) m.note=it.note||""; }
    const k=baKey(m); if(seen.has(k)) return; seen.add(k); out.push(m); };
  predictDue().filter(d=>!f || d.name.toLowerCase().includes(f)).forEach(d=>{ const it=onList(d.name,d.cat);
    push({name:d.name, cat:d.cat, qty:it?(it.qty||1):(d.qty||1), weight:it?(it.weight||""):"", onId:it&&it.id, predKey:it?null:d.key}); });
  state.buyAgain.filter(e=>!f || e.name.toLowerCase().includes(f)).forEach(e=>{ const it=state.items.find(i=>itemIsReg(i,e.name,e.cat,e.note));   // v2.68: and the same note
    push({name:e.name, cat:e.cat, note:e.note||"", qty:it?(it.qty||1):(e.qty||1), weight:it?(it.weight||""):(e.weight||""), onId:it&&it.id, ba:!it}); });
  for(const c of catList()){ const words=DICT[c.id]; if(!words) continue;
    for(const w of [...new Set(words)]){ if(DICT_HIDE.has(w) || (f && !w.includes(f))) continue; const it=onList(w,c.id);
      push({name:w, cat:c.id, qty:it?(it.qty||1):1, weight:it?(it.weight||""):"", onId:it&&it.id, dict:!it}); } }
  return out;
}
// v1.34 item 4: render a match as the app's literal shop pill, following Tile appearance
// (Full/Empty) exactly like a real unchecked list item — no special "selected" override;
// the picked item's persistence is shown via the Item Details panel, not the pill itself.
function addPillHTML(m, firstOfName){
  const cat=CAT(m.cat)||{color:"var(--muted2)"};
  const on=!!m.onId;
  const full=itemFill()==='full';
  const style = full ? fullStyle(cat.color, !!on) : itemFill()==="soft" ? softStyle(cat.color) : (itemFill()==="empty" ? `border-left:1.5px solid var(--line)` : `border-left:4px solid ${catEdge(cat.color, !!on)}`);
  const qcol = metaCol(cat.color, !!on, full);
  const em=itemIcon(m.name,m.cat);
  const attr = on ? `data-add-inc="${m.onId}"` : (m.predKey?`data-add-pred="${esc(m.predKey)}"` : m.ba?`data-add-ba="${esc(m.name)}|${m.cat}" data-reg-note="${esc(m.note||"")}"` : `data-add-dict="${esc(m.name)}|${m.cat}"`);
  const another = (on && firstOfName!==false) ? `<button class="pill addanother" data-add-another="${m.onId}" style="border:1.5px dashed var(--accent);color:var(--accent-tx);background:transparent">+ ${esc(t("another"))} ${esc(cap(m.name))}</button>` : "";   // v2.90
  return tileHTML({ cls:"", attrs:attr, style, color:cat.color, full: full && on, icon:tileIcon(em, qcol, ""), name:cap(m.name), note:m.note||"", amt:amtText(m.qty, m.weight), marks:[] }) + another;   // v3.24: the one tile (v2.90: the note too, so two Tofus read apart)
}
// v1.34 item 4: nothing typed → nothing shown (no browsing). Typing shows matches as a
// single horizontally-scrolling row of the app's literal item pills — same look as the real
// list (tile appearance / style / icons / text size), no category grouping.
function addSheetRows(){
  // v1.36 item 9: while the edit panel is open the live fragment is empty (the bar shows the picked
  // item), so fall back to the query that produced these results — the pills stay put until Done.
  const frag = addEditId ? addLastQuery : addFrag();
  const f = frag.toLowerCase();
  const dashed = `class="pill addstart" style="border:1.5px dashed var(--accent);color:var(--accent-tx);background:transparent"`;
  const smartT = smartOn() ? `<button ${dashed} data-add-smart aria-label="${t("Smart add")}">✨ ${t("Smart add")}</button>` : "";
  /* with nothing typed, the ways in. A photo is the round +'s own way, so Type doesn't offer it again (O, 27 December 2026: "when pressing text, I
     don't want to see photo and camera as option above keyboard"); the wide Add items button opens this sheet directly, so there it stays, as one button */
  if(!frag){ const ways = smartT + (srchAlign()==="bar" ? "" : `<button ${dashed} data-add-photo aria-label="${t("Photo of your list")}">${CAMERA_SVG(18)} ${t("Photo")}</button>`);
    return (addEditId || !ways) ? "" : `<div class="shop addwrap"><div class="pills addgrid addstartrow">${ways}</div></div>`; }
  const segs=(draftMain||"").split(/[,\n]/).map(s=>s.trim()).filter(Boolean);
  const p=parseEntry(frag);
  const lbl= segs.length>1 ? tf("Add {n} items", { n:segs.length }) : tf("Add “{x}”", { x:(p.qty>1?p.qty+"× ":"")+(p.weight?esc(showAmt(p.weight))+" ":"")+esc(cap(p.name)) });
  // the "Add …" pill is a commit action for what's typed — meaningless while the edit panel owns the bar
  /* v2.56 item 7: the tile shows the drawing the item would get (the empty basket when its name matches none), and Smart add
     sits right after it */
  const tIc = segs.length>1 ? "" : itemIcon(p.name, guessCat(p.name)||"others");
  const typed = addEditId ? "" : `<button class="pill" data-add-typed style="border:1.5px dashed var(--accent);color:var(--accent-tx);background:transparent">${tIc?`<span class="pemoji" aria-hidden="true">${tIc}</span>`:""}${esc(lbl)}</button>${smartT}`;
  /* v1.66 item 1: a bounded list. `addMatches` walks the whole dictionary, so a one-letter query
     returned everything — fine when the results were one clipped row, but they wrap now and the
     panel would have to scroll through hundreds of them to reach the search bar. */
  const ms=addMatches(f).slice(0, 36);
  const cells = typed + ms.map((m,i)=>addPillHTML(m, ms.findIndex(x=>x.onId && x.name.toLowerCase()===m.name.toLowerCase())===i)).join("");   // v2.90: one "+ another" per name
  /* v1.43 item 4: `largeCols()>1`, not `>0` — large·1 is now the list layout, and emitting
     `gridmode grid1` here turned the single horizontally-scrolling result strip into a one-column
     grid. The list look wants the base shop-pill sizing, exactly as the old "list" mode did. */
  return `<div class="shop addwrap"><div class="zoomer ${styl()}${(dispBase()==='large'&&largeCols()===0)?' largevar':''}${(dispBase()==='large'&&largeCols()>1)?(' gridmode grid'+largeCols()):''}${tileAll()?' tileall':''}" style="transform:scale(${dens()});transform-origin:top left;width:calc(100% / ${dens()})"><div class="pills addgrid">${cells}</div></div></div>`;   /* v2.42: .pills, so the results take the list's own grid and tile sizes */
}
function addBodyHTML(){
  /* v1.47: once an item is picked, its Edit panel is the whole point of the sheet — the leftover
     result pills under it were clutter (and pushed the panel up out of reach). Show one or the
     other, never both. */
  if(addEditId) return addEditPanel();
  _aeFoldKey="";   // v2.57 item 9a: the panel is closed — the next one opens folded, even for the same item
  return addSheetRows();
}
function addSheet(){
  return `<div class="sheet-bg" id="addBg"><div class="addsheet-under" id="addUnder" aria-hidden="true"></div><div class="sheet addsheet" id="addSheet" data-look="add">
    <div class="addsheet-grab" id="addGrab" aria-hidden="true"><span class="grabbar"></span></div>
    <div class="addsheet-body" id="addSheetBody">${addBodyHTML()}</div>
    <div class="addsheet-foot">
      <div class="addsheet-barrow">
        <div class="searchbar">
          <span class="searchbar-ic" aria-hidden="true">${SEARCH_SVG}</span>
          <div class="inwrap"><textarea id="mainInput" rows="1" enterkeyhint="done" placeholder="${addEditId?t('Next item…'):t('Add item…')}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"></textarea><button class="clearbtn" id="mainClear" aria-label="Clear">×</button></div>
        </div>
        <button class="addsheet-donebtn" id="addDone" aria-label="${t("Cancel and return to the shop page")}">${t("Cancel")}</button>
      </div>
    </div>
  </div></div>`;
}
function addKeepScroll(fn){ const sb=document.getElementById("addSheetBody"); _addScrollY=sb?sb.scrollTop:0; fn();
  const s2=document.getElementById("addSheetBody"); if(s2) s2.scrollTop=_addScrollY; }
/* v1.44 item 5: a qty/weight tap re-renders the body, which used to reset the panel's scroll to the
   top and blur the search bar — the panel jumped and the keyboard dropped. Keep both: restore the
   scroll offset, and re-focus the bar only if it held focus before the write. */
/* v1.47: the body it rebuilds contains the Edit panel's name field, so restoring focus only to
   #mainInput meant typing in the name (or any save() echo arriving mid-edit) destroyed the focused
   element and iOS dropped the keyboard. Remember which field had focus and where the caret was, and
   put both back. */
let _refreshingAddBody=false;
function refreshAddBody(){ const sb=document.getElementById("addSheetBody"); if(!sb) return;
  /* v1.47: re-entrancy guard. Rewriting the body REMOVES the focused name field, which fires its own
     blur handler, which calls straight back in here — and that nested call captures activeElement as
     <body> and so restores focus to nothing, undoing the restore the outer call had just done. That
     is why typing a letter in the name still dropped the keyboard. */
  if(_refreshingAddBody) return;
  _refreshingAddBody=true;
  try{
  const keepY=sb.scrollTop;
  const a=document.activeElement;
  let sel=null;
  const key = (a && a.id==="mainInput") ? "#mainInput"
            : (a && a.dataset && a.dataset.aeName) ? `[data-ae-name="${a.dataset.aeName}"]`
            : null;
  if(key){ try{ sel=[a.selectionStart, a.selectionEnd]; }catch(e){ sel=null; } }
  sb.innerHTML=addBodyHTML(); wireAddRows(); wireAddEdit();
  const s2=document.getElementById("addSheetBody"); if(s2) s2.scrollTop=keepY;
  const inp=document.getElementById("mainInput"); if(inp) inp.placeholder = addEditId?t("Next item…"):t("Add item…");
  if(key){
    const el=document.querySelector(key);
    if(el){ el.focus();
      const end=(el.value||"").length;
      const s0 = sel ? Math.min(sel[0], end) : end, s1 = sel ? Math.min(sel[1], end) : end;
      try{ el.setSelectionRange(s0,s1); }catch(e){} }
  }
  aeShowTile();   // v3.36
  } finally { _refreshingAddBody=false; } }
/* v1.45: THE reason picking an item closed the keyboard. A full render() rebuilds app.innerHTML,
   which removes the focused #mainInput from the document — and iOS dismisses the keyboard the
   instant that happens, which also un-pins the sheet to full height. While the add sheet owns the
   screen the page behind it is not even visible, so refresh only the sheet body: #mainInput lives
   in .addsheet-foot, outside #addSheetBody, so it is never touched and focus survives.
   Two separate call paths were doing it — the add itself (addEntries/addFromRegular/predictDismiss)
   and the Firestore snapshot that echoes our own write back. The second one is why this reproduced
   on a real phone but never in the headless tests, where Firebase is stubbed out. */
function renderKeepingAdd(){
  /* v2.88 (the household: "after one letter in the note the keyboard disappears and the letter becomes a tag"): a change from
     the database — another phone's, or this phone's own write echoed back — never rebuilds a sheet under a field being typed
     in. The redraw waits until the field is left. */
  const a=document.activeElement;
  if(applyingRemote && a && a.matches && a.matches("input, textarea") && a.closest("#addSheetBody, #sheet, .socnew, #socTSheet")){
    if(!a._redrawDue){ a._redrawDue=true; a.addEventListener("blur", ()=>{ a._redrawDue=false; setTimeout(renderKeepingAdd, 0); }, { once:true }); }
    return; }
  if(addOpen && document.getElementById("addSheet")){ refreshAddBody(); return; }
  render();
}
function removeFromList(id){ const it=state.items.find(i=>i.id===id); if(!it) return; playPlan(false);   // v1.14 add-sheet "unselect"
  state.items=state.items.filter(i=>i.id!==id); save(); renderKeepingAdd(); }
function editItemById(id){ const it=state.items.find(i=>i.id===id); if(!it) return;                     // open the full edit menu (as on the shopping page)
  /* v1.44 item 5: leaving the sheet for the full edit menu is not a Cancel — keep what was added, and
     go through the shared teardown so the body scroll lock is released. */
  if(addOpen) commitAddSheet(); else addOpen=false;
  quickEdit=null; editing={kind:"item", ...it}; render(); }
// v1.32/v1.34/v1.35: after picking a result, show its full edit-item details inline above the
// search bar (keyboard stays up). The bar mirrors "Name qty× weight, " and re-syncs on every
// live edit (syncAddEditInput) so typing after it continues the next fragment.
function openAddEdit(id){
  /* v2.92: moving on from one pick to another folds the previous one at once; if the one being opened was itself folded
     away, open the item it folded into */
  if(addEditId && addEditId!==id){ const was=state.items.find(i=>i.id===id);
    if(foldStaged() && was && !state.items.some(i=>i.id===id)){ const nk=String(was.name||"").trim().toLowerCase();
      const into=state.items.find(j=>!j.checked && String(j.name||"").trim().toLowerCase()===nk && j.cat===was.cat && noteKey(j.note)===noteKey(was.note));
      if(into) id=into.id; } }
  const it=state.items.find(i=>i.id===id); if(!it) return;
  addLastQuery = addEditId ? addLastQuery : addFrag();   // v1.36 item 9: keep the pills that produced this pick
  addEditId=id;
  /* v2.92b: the bar's mirror of the item already open is not typed text — re-opening must not make it the "prefix" */
  const v=(addEditId && _addMirror && (draftMain||"").startsWith(_addMirror)) ? (addEditPrefix||"")+(draftMain||"").slice(_addMirror.length) : (draftMain||""); const i=Math.max(v.lastIndexOf(","), v.lastIndexOf("\n"));
  addEditPrefix = i>=0 ? v.slice(0,i+1)+" " : "";
  syncAddEditInput(it);
  refreshAddBody();
  const sb=document.getElementById("addSheetBody"); if(sb) sb.scrollTop=0;   // v1.35 item 1: always open on the top of the panel
  const mi=document.getElementById("mainInput"); if(mi) mi.focus();
  _aeSig="";   /* v3.51: a newly opened item gets one full paint first */
  aePagePaint(); }
/* v3.36 (the household's design): the item being set in the + sheet shows on the list just above the sheet, glowing, and every
   change made in the panel shows on it. The page behind is redrawn (render() leaves the sheet alone: it lives in <body>, and
   the search bar keeps the keyboard), then scrolled — the page is locked, so by moving the lock — until the tile sits just
   above the sheet and below the top bar. A tile that is not drawn (a folded category) is left alone. */
let _aePaint=0, _aeSig="";
/* v3.51: what can move a tile to another place on the list — its category, name, shop, flags, tick. While none of these changed
   since the last full paint, only the item's own tile is redrawn (amount, unit, note, photo); anything else redraws the page.
   The swapped tile is not wired: the sheet's backdrop covers the page, and closing the sheet redraws everything. */
function aeSig(it){ return [it.id, it.cat, it.name, it.where||"", (Array.isArray(it.tags)?it.tags:[]).join(","), it.starred?1:0, it.checked?1:0].join("|"); }
function aeTileOnly(){ const it=state.items.find(i=>i.id===addEditId); if(!it || aeSig(it)!==_aeSig) return false;
  const tl=document.querySelector(`#app [data-pill="${CSS.escape(it.id)}"]`), cat=CAT(catShown(it.cat))||CAT(it.cat); if(!tl || !cat) return false;
  const box=document.createElement("div"); box.innerHTML=pillHTML(it, cat); if(box.children.length!==1) return false;
  tl.replaceWith(box.firstElementChild); return true; }
function aePagePaint(){ cancelAnimationFrame(_aePaint); _aePaint=requestAnimationFrame(()=>{ if(!addOpen || !addEditId) return;
  if(!aeTileOnly()){ render(); const it=state.items.find(i=>i.id===addEditId); _aeSig = it ? aeSig(it) : ""; }
  aeShowTile(); setTimeout(aeShowTile, 260); }); }
function aeShowTile(){
  document.querySelectorAll("#app .aeglow").forEach(e=>e.classList.remove("aeglow"));
  const tl = (addOpen && addEditId) ? document.querySelector(`#app [data-pill="${CSS.escape(addEditId)}"]`) : null, as=document.getElementById("addSheet");
  if(!tl || !as){ aeSpotOff(); return; }
  tl.classList.add("aeglow");
  /* v3.39 (the household's pick, option B): the top bar, the in-cart bar and the card panel step aside while an item is being set,
     so the tile has room just above the sheet; and the dimming leaves that one tile bright (a spotlight) */
  document.documentElement.classList.add("aelift");
  if(_locked){ const top=as.getBoundingClientRect().top, r=tl.getBoundingClientRect(), hb=safeTop();
    let d=0; if(r.bottom > top-12) d=r.bottom-(top-12); else if(r.top < hb+8) d=r.top-(hb+8);
    if(Math.abs(d) >= 1){ _lockY=Math.max(0, _lockY+d); document.body.style.top=(-_lockY)+"px"; } }
  const bg=document.getElementById("addBg"); if(!bg) return;
  let sp=document.getElementById("aeSpot"); if(!sp){ sp=document.createElement("div"); sp.id="aeSpot"; sp.setAttribute("aria-hidden","true"); bg.insertBefore(sp, bg.firstChild); }
  const r=tl.getBoundingClientRect(); bg.classList.add("aespot");
  sp.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(tl).borderTopLeftRadius}`; }
function aeSpotOff(){ document.documentElement.classList.remove("aelift"); const sp=document.getElementById("aeSpot"); if(sp) sp.remove();
  const bg=document.getElementById("addBg"); if(bg) bg.classList.remove("aespot"); }
var _safeTop=null;   // v3.39: the status bar's height (env(safe-area-inset-top)), measured once
function safeTop(){ if(_safeTop===null){ try{ const p=document.createElement("div"); p.style.cssText="position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px);visibility:hidden"; document.body.appendChild(p); _safeTop=p.getBoundingClientRect().height||0; p.remove(); }catch(e){ _safeTop=0; } } return _safeTop; }
/* v3.36: "Add note" hugs its words — in Variable rows the note field is as wide as what is typed in it (or its placeholder) */
let _nfCtx=null;
function noteFit(inp){ if(!inp || document.documentElement.getAttribute("data-lk-edit-rows")!=="v" || !inp.closest('[data-look="edit"]')) { if(inp) inp.style.width=""; return; }
  try{ _nfCtx = _nfCtx || document.createElement("canvas").getContext("2d"); const cs=getComputedStyle(inp);
    _nfCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    inp.style.width = Math.ceil(_nfCtx.measureText(inp.value || inp.placeholder || "").width + 3) + "px"; }catch(e){} }
function noteFitAll(root){ (root || document).querySelectorAll(".ednotefree .ednotein").forEach(noteFit); }
if(typeof document !== "undefined"){ document.addEventListener("input", e=>{ const tg=e.target; if(tg && tg.matches && tg.matches(".ednotefree .ednotein")) noteFit(tg); }, true);
  try{ document.fonts && document.fonts.ready.then(()=>noteFitAll()); }catch(e){} }
// v1.35 item 6: mirror the item's current name/qty/weight in the search bar as it's edited live.
/* v2.92b (the household: "adding Hooks ×2 also added 'Hooks 2×'; a blue Door also added a plain Door"): the search bar mirrors
   the open item ("Hooks 2×, ") — text that is ALREADY on the list. Leaving the panel (Save, Remove, the item gone, typing on)
   used to leave that mirror in the bar as if it were typed, and the return key then added it again. Leaving now keeps only
   what was really typed before the pick (addEditPrefix) plus anything typed after the mirror. */
var _addMirror="";   // var: boot-order rule
function leaveAddEdit(v){ const m=_addMirror; let rest="";
  if(typeof v==="string" && m){ rest = v.startsWith(m) ? v.slice(m.length) : (v.length > m.length ? v.slice(m.length) : ""); }
  addEditId=null; _addMirror=""; draftMain=(addEditPrefix||"")+rest.replace(/^\s+/,"");
  const mi=document.getElementById("mainInput"); if(mi){ mi.value=draftMain; grow(mi); } }
function syncAddEditInput(it){
  const meta=[(it.qty>1?it.qty+"×":""), it.weight].filter(Boolean).join(" ");
  draftMain = addEditPrefix + cap(it.name) + (meta?" "+meta:"") + ", "; _addMirror = draftMain;
  const mi=document.getElementById("mainInput"); if(mi){ mi.value=draftMain; grow(mi); }
}
function findItem(name,cat){ return state.items.find(i=>!i.checked && i.name.toLowerCase()===String(name).toLowerCase() && i.cat===cat); }
/* v1.14 add-sheet rows: quick tap = select/unselect (add ⇄ remove); long press = edit menu.
   Replaces the old "second tap increments qty". */
function wireAddRows(){
  /* v1.63 item 1 / v1.66 item 1: these pills sit inside a scrolling area — the panel's own vertical
     scroll now that the results wrap (v1.66) rather than the old horizontal strip — so cancelling
     `pointerdown` would freeze that scroll. Focus is held by cancelling `mousedown` instead, and a
     press that travels is abandoned so a scroll across the results never adds an item. Long-press
     still opens the item's panel. */
  const press=(b, shortFn, longIdFn, refocus)=>{
    let sx=0, sy=0, moved=false;
    b.oncontextmenu=e=>e.preventDefault();
    b.onmousedown=e=>e.preventDefault();
    b.onpointerdown=e=>{ sx=e.clientX; sy=e.clientY; moved=false; pressStart(); };
    b.onpointermove=e=>{ if(!moved && (Math.abs(e.clientX-sx)>10 || Math.abs(e.clientY-sy)>10)){ moved=true; pressCancel(); } };
    b.onpointerleave=pressCancel; b.onpointercancel=pressCancel;
    b.onpointerup=()=>{ pressCancel();
      if(moved){ moved=false; return; }
      /* v1.40 item 1: a long press on a search result now opens the SAME inline "Edit item" panel a
         tap does. It used to jump to the full-screen edit sheet, which closed the keyboard. */
      if(longFired){ const id = longIdFn && longIdFn(); if(id) openAddEdit(id); return; }
      addKeepScroll(shortFn);
      const m=document.getElementById("mainInput"); if(m) m.focus();
    };
  };
  document.querySelectorAll("[data-add-typed]").forEach(b=>press(b,
    ()=>{ const t=(draftMain||"").trim(); if(t){ draftMain=""; playPlan(true); const before=new Set(state.items.map(i=>i.id));
      stageAdds(()=>addEntries(t,null));
      /* v2.29: a new name opens its details, the way a Regular does — one new item; several typed at once stay as they are */
      const fresh=state.items.filter(i=>!before.has(i.id)); if(fresh.length===1) openAddEdit(fresh[0].id); } }, null, true));
  /* v2.56 item 7: Smart add, photo and paste tiles (the ✨ beside the search bar is gone) */
  document.querySelectorAll("[data-add-smart]").forEach(b=>{ b.onmousedown=e=>e.preventDefault();
    b.onclick=()=>{ const m=document.getElementById("mainInput");
      if(!m || !m.value.trim()){ if(m) m.focus(); showToast("Type or paste a list, then tap Smart add"); return; }
      smartAdd(); }; });
  document.querySelectorAll("[data-add-photo]").forEach(b=>{ b.onclick=smartPhoto; });
  document.querySelectorAll("[data-add-ba]").forEach(b=>{ const p=b.dataset.addBa.split("|"), cat=p.pop(), name=p.join("|"), note=b.dataset.regNote||"";
    /* v2.42 added a Regular picked here without its panel; v2.43 (the household): picked from "+ Add items", its Edit item panel
       opens straight away, as for any other pick. (A tap under "Add from your regulars" still just adds it.) */
    const fnd=()=>state.items.find(i=>itemIsReg(i,name,cat,note));   // v2.68: the item of this Regular's note
    const go=()=>{ stageAdds(()=>addFromRegular(name,cat,note)); const it=fnd(); if(it) openAddEdit(it.id); };
    press(b, go, ()=>{ stageAdds(()=>addFromRegular(name,cat,note)); const it=fnd(); return it&&it.id; }); });
  document.querySelectorAll("[data-add-dict]").forEach(b=>{ const p=b.dataset.addDict.split("|"), cat=p.pop(), name=p.join("|");
    const go=()=>{ playPlan(true); stageAdds(()=>addEntries(name,cat)); const it=findItem(name,cat); if(it) openAddEdit(it.id); };
    press(b, go, ()=>{ playPlan(true); stageAdds(()=>addEntries(name,cat)); const it=findItem(name,cat); return it&&it.id; }); });
  document.querySelectorAll("[data-add-inc]").forEach(b=>{ const id=b.dataset.addInc;
    press(b, ()=>openAddEdit(id), ()=>id); });   // v1.32 on-list result: tap opens its details, long-press full edit
  /* v2.90: "+ another <name>" — a new item of the same name (addEntries would fold it into the plain one), its note field focused */
  document.querySelectorAll("[data-add-another]").forEach(b=>{ const id=b.dataset.addAnother;
    let nid=null;
    const mk=()=>{ const src=state.items.find(i=>i.id===id); if(!src) return null; playPlan(true); stageAdds(()=>{ nid=anotherItem(src).id; save(); renderKeepingAdd(); }); return nid; };
    const go=()=>{ const n=mk(); if(!n) return; openAddEdit(n);
      /* press() puts focus back on the search bar after a tap — move it to the new item's note just after (same gesture, the keyboard stays up) */
      queueMicrotask(()=>{ const f=document.querySelector(`[data-ae-note="${n}"]`); if(f) f.focus(); }); };
    press(b, go, ()=>mk()); });
  document.querySelectorAll("[data-add-pred]").forEach(b=>{ const k=b.dataset.addPred;
    const go=()=>{ stageAdds(()=>predictAdd(k)); const rec=purch[k]; const it=rec&&findItem(rec.name,rec.cat); if(it) openAddEdit(it.id); };
    press(b, go, ()=>{ const rec=purch[k]; if(!rec) return null; stageAdds(()=>predictAdd(k)); const it=findItem(rec.name,rec.cat); return it&&it.id; }); });
}
// v1.32 the inline "Item Details" panel (shown above the search bar after a pick). Edits mutate the
// real item and refresh only the results body, so the keyboard stays up for the next item.
// v1.35 item 4: the SAME content as the long-press "Edit item" sheet (star, qty, weight, name,
// flags, Category, Subcategory) — but wired for live inline editing (data-ae-*): every change
// mutates the real item immediately, no separate Save step, keyboard/search bar never close.
/* v1.62 item 5: one weight control for both editors. `id` scopes the popover to its item so two
   panels can never fight over one open flag. */
/* v1.63 item 1: a control that lives inside a SCROLLING box cannot cancel `pointerdown` — that is
   the event whose default IS the pan, which is why neither the weight popover nor the results strip
   could be dragged. Focus (and so the keyboard) is held by cancelling `mousedown` instead, the event
   that actually moves focus, and the tap is abandoned if the finger travels, so a scroll never
   commits a choice. */
function tapNoScroll(el, fn){
  let sx=0, sy=0, moved=false;
  el.onmousedown=e=>e.preventDefault();
  el.onpointerdown=e=>{ sx=e.clientX; sy=e.clientY; moved=false; };
  el.onpointermove=e=>{ if(Math.abs(e.clientX-sx)>10 || Math.abs(e.clientY-sy)>10) moved=true; };
  el.onclick=e=>{ if(moved){ moved=false; return; } fn(e); };
}
/* v1.63 item 1: NOT a bug — recorded here so it is not "fixed" again. The strip is drawn inside a
   `transform:scale(dens())` zoomer, which looks like it should leave the scroll extent behind. It does
   not: a scroll container's scrollable overflow region is measured from its descendants' TRANSFORMED
   boxes, so the extent already tracks Text size (measured 1407px at 100% and 1688px at 120% for the
   same content). The strip was unreachable because the pills cancelled `pointerdown`, and nothing else.
   A margin correction here would only have added dead space. */
/* v1.64 item 1: the popover is gone. `.wpop` was position:absolute inside `#addSheetBody`, and an
   overflow container clips its absolutely-positioned descendants — so the list was cut off at the
   panel's edge (measured: clipped mid-way through `100g`) with the remainder hidden behind the search
   bar, and no amount of flipping it upward could help. The choices are part of the panel's flow now,
   exactly like the Category and Subcategory chips directly below them: the button expands a wrapping
   grid, the body scrolls to it, and nothing can be clipped by anything. */
const WEIGHTS = ["","cup","tsp","Tbsp"];   // v2.76: the packs, grams, kilos and litres are counters (wCounters)   // v2.76: the 100g…10kg chips became the g / kg / L counters below
/* v2.76: three counters under the Unit chips — g by 100 (100–2000), kg by 0.5 (0.5–20), L by 0.5 (0.5–10) */
const WCOUNT = { g:{ step:100, min:100, max:900 }, kg:{ step:0.5, min:0.5, max:20 }, L:{ step:0.5, min:0.5, max:10 }, pack:{ step:2, min:2, max:12 } };   // v2.77: in the household's order — g, kg, L, pack
function wParse(w){ const m=String(w||"").trim().match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|pack)$/i); if(!m) return null;
  const u=m[2].toLowerCase(); return { n:parseFloat(m[1].replace(",",".")), u: u==="l" ? "L" : u }; }
function wFmt(n, u){ return String(+n.toFixed(1)).replace(/\.0$/,"") + (u==="pack" ? " pack" : u); }   // v2.76: "6 pack", as the old chips wrote it
function wStep(cur, u, dir){ const c=WCOUNT[u], p=wParse(cur), n=(p&&p.u===u) ? p.n : null;
  if(n==null) return dir>0 ? wFmt(c.min,u) : (cur||"");
  if(dir<0 && n<=c.min) return "";
  const v=Math.min(c.max, Math.max(c.min, Math.round((n+dir*c.step)/c.step)*c.step)); return wFmt(v,u); }
function wCounters(attr, key, cur){ const p=wParse(cur);
  return Object.keys(WCOUNT).map(u=>{ const on=p&&p.u===u;
    /* v2.77 (the household): no separate label — an empty counter shows its unit ("g", "Pack"), a set one its amount ("500g") */
    return `<div class="wcount${on?' on':''}"><span class="eqty"><button ${attr}="${key}|${u}|-1" aria-label="${t("Less")} ${u==="pack"?t("Pack"):u}">−</button><span class="wcount-v">${on?esc(wFmt(p.n,u)):(u==="pack"?t("Pack"):u)}</span><button ${attr}="${key}|${u}|+1" aria-label="${t("More")}">+</button></span></div>`; }).join(""); }
/* v2.76: an opened row's choices are shown to their end — the sheet scrolls just enough, the page behind does not */
function edShowEnd(root, row){ const c=root && root.querySelector(`.edcell[data-row="${row}"][data-open="1"]`);
  const last=c && c.querySelector(".wgrid > :last-child, .edchips > :last-child"); if(last) last.scrollIntoView({ block:"nearest" }); }
function weightChips(id, cur){
  if(wOpen!==id) return "";
  const chip=w=>`<button role="option" class="catchip${(cur||"")===w?' on':''}" data-w-set="${id}|${esc(w)}">${w?esc(w):t("Unit")}</button>`;
  return `<div class="wgrid" role="listbox">${chip("")}${wCounters("data-wstep", id, cur)}${WEIGHTS.filter(Boolean).map(chip).join("")}</div>`;   // v2.77: Unit, g, kg, L, pack, then cup, tsp, Tbsp
}
function addEditPanel(){
  const it=state.items.find(i=>i.id===addEditId);
  if(!it){ leaveAddEdit(); return addSheetRows(); }
  if(!_aeOrig || _aeOrig.id!==it.id) _aeOrig={ id:it.id, name:it.name, cat:it.cat };   // v2.65: the key it had when the panel opened, for regularFrom
  aeFold("ae|" + it.id);   // v2.57 item 9a
  const cat=CAT(it.cat)||null;
  const flags=[{k:"urgent",label:t("Urgent")},{k:"discount",label:t("If on sale")}];   // v2.63: no "If convenient" button (the tag itself stays)
  const vLay = lkLay("edit","rows")==="v";   // v3.36
  const moreBox = vLay ? photoSecHTML({ kind:"item", ...it }) : "";   // v3.36: the arrow opens the photo here too
  const catChips = catList().map(c=>`<button class="catchip" data-ae-cat="${it.id}|${c.id}" style="${it.cat===c.id?`background:${c.color};border-color:${c.color};color:#fff`:''}">${catIcon(c,15)} ${esc(catLabel(c))}</button>`).join("");
  return `<div class="addedit" data-look="edit">
    ${/* v1.46 item 2: tighter heading + 40px controls — the panel has to share the screen with the
          keyboard, so every row it saves is a row you don't have to scroll to. */""}
    ${/* v2.63 item D: the title IS the name field; then flags, Quantity, Measure, Note, Category (no Subcategory) */""}
    ${/* v2.71: the Note moves up to right below the title; "Measure" is now "Unit" */""}
    <input class="edtitle" data-ae-name="${it.id}" value="${esc(it.name)}" aria-label="${t("Item name")}" />
    <div class="edrows">${/* v2.74: the rows in cells, as in Edit item */""}
    <div class="edcell" data-row="note">${noteSecHTML(it.note||"", it.name, { input:`data-ae-note="${it.id}"`, chip:"data-ae-notechip" })}</div>
    <div class="edcell" data-row="qty"><div class="editsec edrow"><span class="editsec-l">${t("Quantity")}</span><span class="eqty"><button data-ae-minus="${it.id}" aria-label="${t("Less")}">−</button><span>${it.qty||1}</span><button data-ae-plus="${it.id}" aria-label="${t("More")}">+</button></span></div></div>
    <div class="edcell" data-row="unit"${wOpen===it.id?' data-open="1"':''}><button class="editsec" data-w-open="${it.id}" aria-expanded="${wOpen===it.id}" aria-label="${t("Unit")}"><span class="editsec-l">${t("Unit")}</span><span class="editsec-v"><span class="edval">${esc(it.weight||t("Unit"))} <span class="editsec-ch">${wOpen===it.id?'▾':'▸'}</span></span></span></button>
    ${weightChips(it.id, it.weight)}</div>
    ${/* v1.59 item 3: the weight is the same wheel the shop-page Edit item uses, in the same place —
          between the quantity and the name. It was a scrolling chip strip on its own row here, which
          is a second way to do one thing and cost a row of a panel that already shares the screen
          with the keyboard. */""}
    <div class="edcell" data-row="cat"${editCatOpen?' data-open="1"':''}><button class="editsec" data-ae-sechead="cat" aria-label="${t("Category")}"><span class="editsec-l">${t("Category")}</span><span class="editsec-v"><span class="edval">${cat?`${catIcon(cat,14)} ${esc(catLabel(cat))}`:'—'} <span class="editsec-ch">${editCatOpen?'▾':'▸'}</span></span></span></button>
    ${editCatOpen ? `<div class="edchips">${catChips}<button class="catchip" data-ae-addcat="${it.id}" style="border-style:dashed;font-weight:800">${t("＋ New")}</button></div>` : ""}</div>
    ${vLay ? (()=>{ const ws=rcSavedStores(), w=it.where||"", wl0=whereIds({ where:w }), wl=ws.filter(s=>wl0.some(x=>sameShop(x, s.id))).map(s=>s.id), cur=whereNames(wl0).join(", ");   /* v3.36: Where to buy on the line, as in Edit item */
      return `<div class="edcell" data-row="where"${editWhereOpen?' data-open="1"':''}><button class="editsec" data-ae-sechead="where" aria-expanded="${editWhereOpen}" aria-label="${t("Where to buy")}"><span class="editsec-l">${t("Where to buy")}</span><span class="editsec-v"><span class="edval">${esc(cur||t("Anywhere"))} <span class="editsec-ch">${editWhereOpen?'▾':'▸'}</span></span></span></button>
      ${editWhereOpen ? `<div class="edchips"><button class="catchip" data-ae-ew="${it.id}|" style="${!w?'background:var(--btn);border-color:var(--btn);color:#fff':''}">${t("Anywhere")}</button>${ws.map(s=>`<button class="catchip" data-ae-ew="${it.id}|${esc(s.id)}" style="${wl.includes(s.id)?'background:var(--btn);border-color:var(--btn);color:#fff':''}" aria-pressed="${wl.includes(s.id)}">${esc(s.name)}</button>`).join("")}</div>` : ""}</div>`; })() : ""}
    </div>
    ${/* v2.70: the flags sit just above the buttons, as in Edit item */""}
    <div class="addedit-flags edchips edflags${vLay?' edflagrow':''}">${flags.map(f=>{ const on=(it.tags||[]).includes(f.k); return `<button class="flagchip${on?' on':''}" data-ae-flag="${it.id}|${f.k}"><span aria-hidden="true">${FLAG_ICON[f.k]}</span>${f.label}</button>`; }).join("")}${vLay && moreBox ? edArrowHTML(aeMoreOpen, "data-ae-more") : ""}</div>
    ${vLay && moreBox && aeMoreOpen ? `<div class="edmorebox">${moreBox}</div>` : ""}
    <div class="addedit-actions">
      <button class="addedit-remove" data-ae-remove="${it.id}">${TRASH_SVG(16)}${t("Delete")}</button>
      <button class="addedit-done" id="addEditDone">${t("Save")}</button>
    </div>
  </div>`;
}
function wireAddEdit(){
  const cur=()=>state.items.find(i=>i.id===addEditId);
  const touch=it=>{ markDirty(it.id); save(); if(addEditId===it.id){ syncAddEditInput(it); aePagePaint(); } };   /* v3.36: the tile above shows the change · v2.92b: not after the panel was left (a note field blurring on Save re-wrote the mirror) */   // v1.35 item 5/6: persist + re-sync the search bar, keyboard/bar untouched
  document.querySelectorAll("[data-ae-minus]").forEach(b=>b.onpointerdown=e=>e.preventDefault());
  document.querySelectorAll("[data-ae-minus]").forEach(b=>b.onclick=()=>{ const it=cur(); if(it){ it.qty=Math.max(1,(it.qty||1)-1); touch(it); refreshAddBody(); } });
  document.querySelectorAll("[data-ae-plus]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const it=cur(); if(it){ it.qty=(it.qty||1)+1; touch(it); refreshAddBody(); } }; });
  /* v1.62 item 5: preventDefault on pointerdown everywhere in this control — that is the whole point.
     A tap that never moves focus never dismisses the keyboard. */
  document.querySelectorAll("#addSheetBody [data-w-open]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ const id=b.dataset.wOpen; wOpen = (wOpen===id) ? null : id; if(wOpen) editCatOpen=editWhereOpen=false; refreshAddBody();   // v2.83: one list open at a time
      /* v1.64 item 1: the grid is taller than the row it replaced, so bring it into view rather than
         leaving it under the fold of a sheet that is sized to its content. scrollIntoView on a plain
         div moves no focus, so the keyboard is unaffected. */
      edShowEnd(document.querySelector("#addSheetBody"), "unit"); }; });
  /* v2.76: the g / kg / L counters — the Unit row stays open */
  document.querySelectorAll("#addSheetBody [data-wstep]").forEach(b=>tapNoScroll(b, ()=>{
    const [id,u,d]=b.dataset.wstep.split("|"); const it=state.items.find(x=>x.id===id);
    if(it){ it.weight=wStep(it.weight,u,+d); touch(it); refreshAddBody(); }
    const mi=document.getElementById("mainInput"); if(mi) mi.focus();
  }));
  document.querySelectorAll("#addSheetBody [data-w-set]").forEach(b=>tapNoScroll(b, ()=>{
    const [id,w]=b.dataset.wSet.split("|"); const it=state.items.find(x=>x.id===id);
    if(it){ it.weight=w||""; touch(it); refreshAddBody(); }   // v2.77: the list stays open (the household) — the Unit tile closes it
    /* belt and braces: if the platform moved focus anyway, put it straight back inside the same
       gesture, which is the only place iOS will re-raise the keyboard without a flicker. */
    const mi=document.getElementById("mainInput"); if(mi) mi.focus();
  }));
  document.querySelectorAll("[data-ae-flag]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const [id,k]=b.dataset.aeFlag.split("|"); const it=state.items.find(i=>i.id===id); if(it){ const t=Array.isArray(it.tags)?it.tags.slice():[]; const i=t.indexOf(k); if(i<0)t.push(k); else t.splice(i,1); it.tags=t;
      /* v1.62 item 2: "get this now" and "only if you happen to pass it" are opposite instructions —
         an item cannot be both. Selecting one clears the other rather than refusing the tap, so the
         control never feels stuck. */
      if(k==="urgent") it.tags = it.tags.filter(t=>t!=="convenient");
      else if(k==="convenient") it.tags = it.tags.filter(t=>t!=="urgent");
      /* v1.58 item 1: Urgent and the old ★ were two controls for one idea. The chip is now the only
         one, and it keeps `starred` in step so the existing "urgent floats to the top" sort and any
         item saved by an older build both keep working. */
      it.starred = (it.tags||[]).includes("urgent");
      touch(it); refreshAddBody(); } }; });
  document.querySelectorAll("[data-ae-name]").forEach(inp=>{   // no refreshAddBody() per keystroke — would blur the input mid-typing
    inp.oninput=()=>{ const it=state.items.find(i=>i.id===inp.dataset.aeName); if(it){ it.name=inp.value; touch(it); } };
    /* v1.47: only refresh when the field is still in the document — a blur fired BY its removal is
       just the rebuild we are already inside of, never a real "user left the field". */
    inp.onblur=()=>{ if(inp.isConnected) refreshAddBody(); }; });
  /* v1.44 item 5: without the preventDefault the section header steals focus from #mainInput and the
     keyboard drops mid-edit — every sibling control already guards against this. */
  document.querySelectorAll("[data-ae-sechead]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ const k=b.dataset.aeSechead;
      if(k==='cat'){ editCatOpen=!editCatOpen; if(editCatOpen){ wOpen=null; editWhereOpen=false; } }
      else if(k==='where'){ editWhereOpen=!editWhereOpen; if(editWhereOpen){ wOpen=null; editCatOpen=false; } }   // v3.36
      refreshAddBody(); edShowEnd(document.querySelector("#addSheetBody"), k); }; });
  /* v3.36: Where to buy in the panel — shops toggle on and off, Anywhere clears them (as in Edit item) */
  document.querySelectorAll("[data-ae-ew]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const [id,sid]=b.dataset.aeEw.split("|"); const it=state.items.find(i=>i.id===id); if(!it) return;
    if(!sid) it.where=""; else { it.where=whereToggle(whereIds(it), sid).join(","); }
    touch(it); refreshAddBody(); }; });
  /* v3.36: the arrow opens the photo under the flags */
  document.querySelectorAll("[data-ae-more]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ aeMoreOpen=!aeMoreOpen; refreshAddBody(); const mb=document.querySelector("#addSheetBody .edmorebox"); if(mb) mb.scrollIntoView({ block:"nearest" }); }; });
  const sbw=document.getElementById("addSheetBody");
  if(sbw){ sbw.querySelectorAll("[data-ph-take]").forEach(b=>b.onclick=()=>{ const it=cur(); if(it) photoTake(it, b.dataset.phTake==="1"); });
    sbw.querySelectorAll("[data-ph-rm]").forEach(b=>b.onclick=()=>{ const it=cur(); if(it) photoRemove(it); });
    sbw.querySelectorAll("[data-ph-view]").forEach(b=>b.onclick=()=>{ const it=cur(); if(it && it.ph) photoView(it.ph); });
    noteFitAll(sbw); }
  /* v2.57 item 9d: the Note section — its header, the field (saved as typed, like the name) and the suggestion chips */
  document.querySelectorAll("[data-ae-note]").forEach(inp=>{
    /* v2.70: typed text becomes tiles at a comma, Enter or leaving the field — in place, no re-render while typing */
    const it0=()=>state.items.find(i=>i.id===inp.dataset.aeNote);
    const setN=n=>{ const it=it0(); if(it){ it.note=n; touch(it); } };
    inp.oninput=()=>{ setN(inp.value.indexOf(",")>=0 ? noteCommit(inp, aeChip, true) : noteFromWrap(inp.closest(".ednotewrap"))); };   // v2.68: selected chips + the free text
    inp.onkeydown=e=>{ if(e.key===","||e.key==="Enter"){ e.preventDefault(); setN(noteCommit(inp, aeChip)); } };
    inp.onblur=()=>{ if(!inp.isConnected) return; setN(noteCommit(inp, aeChip)); refreshAddBody(); }; });
  function aeChip(b){ b.onpointerdown=e=>e.preventDefault(); b.onclick=e=>{ if(b._noClick){ b._noClick=false; return; } const it=cur(); if(!it) return;
      if(b.closest(".ednotechips") && e.target.closest(".ednotex")){ noteSgHide(b, it.name); return; }   // v2.89: the × hides the suggestion
      it.note=noteChipTap(b); touch(it); };
    noteChipDrag(b, n=>{ const it=cur(); if(it){ it.note=n; touch(it); } }, ()=>{ const it=cur(); return it ? it.name : ""; }); }
  document.querySelectorAll("[data-ae-notechip]").forEach(aeChip);
  document.querySelectorAll("[data-ae-cat]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const [id,cid]=b.dataset.aeCat.split("|"); const it=state.items.find(i=>i.id===id); if(it){ it.cat=cid; catFixFollow(it.name, cid); it.sub=null; touch(it); refreshAddBody(); } }; });
  document.querySelectorAll("[data-ae-sub]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const p=b.dataset.aeSub.split("|"), id=p[0], sub=p[1]||null; const it=state.items.find(i=>i.id===id); if(it){ it.sub=sub; touch(it); refreshAddBody(); } }; });
  /* v1.47: prompt() blurs the page and focus never comes back on its own, so the keyboard stayed
     down after adding a category. Guard the pointerdown like every sibling control, and hand focus
     back to the search bar once the body has been rebuilt. */
  document.querySelectorAll("[data-ae-addcat]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const it=state.items.find(i=>i.id===b.dataset.aeAddcat); if(!it) return; const nm=prompt(t("New category name:"),""); if(nm&&nm.trim()){ const cid=makeCategory(nm); if(cid){ it.cat=cid; it.sub=null; touch(it); refreshAddBody(); const mi=document.getElementById("mainInput"); if(mi) mi.focus(); } } }; });
  document.querySelectorAll("[data-ae-addsub]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const it=state.items.find(i=>i.id===b.dataset.aeAddsub); if(!it) return; const nm=prompt(t("New subcategory name:"),""); if(nm&&nm.trim()){ const sid=makeSub(it.cat,nm); if(sid){ it.sub=sid; touch(it); refreshAddBody(); const mi=document.getElementById("mainInput"); if(mi) mi.focus(); } } }; });
  document.querySelectorAll("[data-ae-remove]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=()=>{ const id=b.dataset.aeRemove; const it=state.items.find(i=>i.id===id);
    if(it){ baForget(it.name, it.cat, it.note); regDrop(it.name, it.cat, it.note); }   // v1.37 item 6 · v2.68: only the Regular of its note
    state.items=state.items.filter(i=>i.id!==id); leaveAddEdit(); save(); refreshAddBody(); const mi=document.getElementById("mainInput"); if(mi) mi.focus(); }; });
  // v1.36 item 2: Done finishes the whole add flow and returns to the shop page — it no longer
  // just dismisses the panel back to another search view that needs a second Done.
  // v1.38 item 3: Save closes the panel but STAYS in the add flow — the keyboard never drops and the
  // caret lands after the trailing comma so the next item can be typed straight away.
  const dn=document.querySelector("#addEditDone"); if(dn){ dn.onpointerdown=e=>e.preventDefault(); dn.onclick=()=>{
    { const it=cur(); if(it){ regularFrom(it, (_aeOrig && _aeOrig.id===it.id) ? _aeOrig : it); save(); showToast(tf("Saved — also in Regulars")); } _aeOrig=null; }   // v2.65: one Save — the list and the Regulars
    leaveAddEdit(); addLastQuery="";
    const mi=document.getElementById("mainInput");
    if(mi){ mi.value=draftMain; grow(mi); mi.focus(); const end=(draftMain||"").length; try{ mi.setSelectionRange(end,end); }catch(e){} }
    refreshAddBody();
    const m2=document.getElementById("mainInput"); if(m2){ m2.focus(); const end=(draftMain||"").length; try{ m2.setSelectionRange(end,end); }catch(e){} }
  }; }
}
// v1.35 item 2: drag the grab handle down to dismiss the add sheet (same feel as a native sheet).
function wireAddSheetDrag(){
  const grab=document.getElementById("addGrab"); const sheet=document.getElementById("addSheet");
  if(!grab || !sheet) return;
  let startY=0, dy=0, dragging=false;
  /* v1.55 item 1: dragging the handle must not blur the field either — same reason as the Cancel button. */
  grab.onpointerdown=e=>{ e.preventDefault(); dragging=true; startY=e.clientY; dy=0; sheet.style.transition="none"; try{ grab.setPointerCapture(e.pointerId); }catch(err){} };
  grab.onpointermove=e=>{ if(!dragging) return; dy=Math.max(0, e.clientY-startY); sheet.style.transform=`translateY(${dy}px)`; };
  const end=()=>{ if(!dragging) return; dragging=false; sheet.style.transition="transform .22s ease";
    if(dy>90){ closeAddSheet(); }   // v1.44 item 5: a swipe-down is a Cancel, same as the button
    else { sheet.style.transform="translateY(0)"; setTimeout(()=>{ if(sheet){ sheet.style.transition=""; sheet.style.transform=""; } },220); }
    dy=0; };
  grab.onpointerup=end; grab.onpointercancel=end;
}
// v1.36: one exit path for the add flow — always lands back on the shop page with nothing left over.
/* v1.44 item 5: two ways out, and they mean opposite things. commitAddSheet() keeps what you added;
   closeAddSheet() is Cancel and takes it back off. Everything else about the teardown is shared. */
/* v2.92 (the household: "I added Can sardine with the note Tomatoe and got two"): an item added in the + sheet whose name,
   category and note now match another unticked item is folded into it — its count added there, the new one dropped. Only
   items added in this sheet (addStaged) are ever dropped; the older one keeps its id, shop, flags and place. */
function foldStaged(){ let n=0;
  for(const id of addStaged.slice()){ const it=state.items.find(i=>i.id===id); if(!it || it.checked) continue;
    const into=state.items.find(j=>j.id!==id && !j.checked && !(addStaged.includes(j.id) && addStaged.indexOf(j.id)>addStaged.indexOf(id))
      && String(j.name||"").trim().toLowerCase()===String(it.name||"").trim().toLowerCase() && j.cat===it.cat && noteKey(j.note)===noteKey(it.note));
    if(!into) continue;
    into.qty=Math.max(1,+into.qty||1)+Math.max(1,+it.qty||1); markDirty(into.id);
    state.items=state.items.filter(i=>i.id!==id); addStaged=addStaged.filter(x=>x!==id); n++; }
  if(n) save();
  return n; }
function commitAddSheet(){
  const folded=foldStaged();   // v2.92: first, so a folded duplicate is not kept as a Regular too
  /* v2.37 (the household's item 4): opened from a Regulars "+" tile, what was added is kept as a Regular too */
  /* v2.90 (the household: "save an item in Regulars without going to the shop first"): with Settings › Shopping › New items
     in Regulars on (the default), what the + sheet added is a Regular at once, not only after a shop */
  if(addFromCat || regNowPref()){ const kept=state.items.filter(i=>addStaged.includes(i.id));
    if(kept.length){ moveToBuyAgain(kept.map(i=>({ name:i.name, cat:i.cat, qty:i.qty, weight:i.weight, sub:i.sub, note:i.note, where:i.where, ...(i.ph?{ph:i.ph}:{}) })));   /* v2.96 PHOTOS hook: ph */ kept.forEach(i=>histLog("regadd", i.name)); save(); } }
  addStaged=[]; addFromCat=null; endAddSheet();
  if(folded) showToast(t("Already on the list — added to its count")); }
function closeAddSheet(){
  addFromCat=null;   // v2.37
  if(addStaged.length){
    const drop=new Set(addStaged);
    state.items = state.items.filter(i=>!drop.has(i.id));
    addStaged=[];
    save();
  }
  endAddSheet();
}
/* v1.54 item 3: the teardown proper — unlock, repaint, re-measure. Split out of endAddSheet so the
   staged close can run it at the right moment (stage 3, under the scrim) rather than up front. */
function finishAddTeardown(){
  aeSpotOff();   // v3.39
  /* v1.40 item 1: the keyboard state and the pin cache belong to the sheet. Leaving kbOffset set meant
     the shop page's floating search pill stayed positioned for a keyboard that is no longer there. */
  kbActive=false; kbOffset=0; _pinLast=""; _botFloor=0;
  const restoreY = unlockPageScroll();
  /* v1.46: removing position:fixed from <body> does not reflow synchronously, so the very next
     syncZoomHeight() measured #bottomnav at its collapsed-layout position — navH came out 0 and the
     floating search pill was placed UNDERNEATH the nav. Force the reflow, then re-measure. */
  void document.body.offsetHeight;
  render();
  syncAddChrome();
  if(restoreY>0) window.scrollTo(0,restoreY);
  applyKb(); syncZoomHeight();
  requestAnimationFrame(()=>{ if(restoreY>0) window.scrollTo(0,restoreY); syncZoomHeight(); });
  setTimeout(syncZoomHeight, 350);
}
/* v1.54 item 3: closing is the opening reversed, stage for stage. openAdd() dims the page and raises
   the keyboard first and only then deploys the sheet; so the close rolls the sheet down first, THEN
   hands the keyboard back, THEN returns the background to the shop page's own colour, and the page
   itself is the last thing to reappear. Doing all four at once is what made a dismissal read as the
   screen simply blinking. */
function endAddSheet(){
  if(_addClosing) return;
  addOpen=false; addEditId=null; addEditPrefix=""; addLastQuery=""; draftMain=""; addStaged=[]; wOpen=null;   // v1.62 item 5: the open weight control is sheet state — it closes with the sheet
  /* v1.50: closing inside the staging window must not let phase 2 fire into a dismissed sheet. */
  if(_addPhase2){ clearTimeout(_addPhase2); _addPhase2=null; }
  _addFocused=false;
  const as=document.getElementById("addSheet"), bg=document.getElementById("addBg");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce || !as || !bg){ finishAddTeardown(); unmountAddSheet(); return; }
  _addClosing=true;
  /* v1.55 item 1: #addUnder is paper-coloured and sized to the keyboard strip — the moment the
     keyboard is gone it is a bright band, and on the accessory-bar ✓ path iOS has already taken the
     keyboard away before we hear about it. Hiding it for the close makes all three exits identical:
     the scrim (which overdraws the whole screen) is what shows under the travelling sheet, whenever
     the keyboard actually happens to leave. */
  const und=document.getElementById("addUnder"); if(und) und.style.display="none";
  /* stage 1 — the sheet travels alone. _botFloor is deliberately still held: the reserved keyboard
     strip is the space it is rolling down through, and releasing it here would re-pin the sheet
     upward mid-travel. */
  void as.offsetHeight;
  as.classList.remove("deploy"); as.classList.add("retract");
  /* Every stage below re-checks the flag before it acts, and openAdd() clears it. A close is ~1.4s
     of scheduled work holding references to a node that a reopen inside that window has already
     replaced: without this, stage 2 would blur the NEW sheet's input (which the accessory-bar
     handler then reads as "done" and closes it) and stage 4 would unmount the new sheet outright. */
  setTimeout(()=>{
    if(!_addClosing) return;
    /* stage 2 — now the keyboard may go. Blurring earlier would have iOS retract it under the sheet
       while the sheet is still up there, which is the jump this whole sequence exists to remove. */
    const a=document.activeElement; if(a && a.blur) a.blur();
    kbActive=false; kbOffset=0; applyKb();
    setTimeout(()=>{
      if(!_addClosing) return;
      /* stage 3 — the background goes back to the shop page's colour, and the page is rebuilt while
         the scrim still covers it, so stage 4 is a reveal rather than a repaint. */
      bg.style.transition="opacity .42s ease"; bg.style.opacity="0";
      finishAddTeardown();
      setTimeout(()=>{ if(!_addClosing) return;
        _addClosing=false; unmountAddSheet(); applyKb(); syncZoomHeight(); }, 420);
    }, 300);
  }, 720);
}
/* v1.49: the sheet lives in <body>, not inside #app. render() rebuilds app.innerHTML wholesale, and
   for one frame that leaves the page empty — what shows through is the page background, which is
   white on Ink and near-black on Dark. That frame IS the reported flash. Keeping the sheet outside
   #app means opening it never re-renders the page at all, and closing can re-render underneath the
   sheet while it still covers the screen. */
function mountAddSheet(){
  if(document.getElementById("addBg")) return;
  const host=document.createElement("div");
  host.innerHTML = addSheet();
  const node=host.firstElementChild;
  if(!node) return;
  document.body.appendChild(node);
  /* v1.50: mount PARKED — scrim transparent, sheet off the bottom edge, no transition. openAdd()
     then runs the two phases. Inserting a node that animates itself in is exactly what made the open
     unsequenced (page, scrim, sheet and keyboard all moving on the same frame). */
  const as0=document.getElementById("addSheet");
  if(as0) as0.classList.add("parked");
  node.style.opacity="0";
  _pinInstant=true;   // v1.49: first pin after mount is written without a transition (see pinAddSheet)
  syncAddChrome();
  wireAddSheet();
  syncZoomHeight();
}
/* the page's own floating pill would otherwise stay visible under the scrim: the templates hide it
   with `!addOpen`, but we are deliberately not re-rendering them any more. */
function syncAddChrome(){
  const fab=document.getElementById("shopAddFabWrap"); if(fab) fab.style.display = addOpen ? "none" : "";
  /* v1.80: your own tiles are floating chrome like the pill, so they go with it — a shortcut sitting
     on top of an open add sheet would be tappable through the scrim. */
  const ut=document.getElementById("utiles");           if(ut) ut.style.display = addOpen ? "none" : "";
}
function unmountAddSheet(){
  const bg=document.getElementById("addBg"); if(bg && bg.parentNode) bg.parentNode.removeChild(bg);
}
function wireAddSheet(){
  if(!addOpen) return;
  wireAddBar();
  const bg=document.getElementById("addBg"); if(bg) bg.onclick=e=>{ if(e.target===bg) closeAddSheet(); };
  /* v1.55 item 1: the same pointerdown guard #mainClear and #smartBtn already carry. Without it,
     tapping Cancel moves focus off the field, iOS begins retracting the keyboard on the spot, and the
     paper-coloured #addUnder strip flashes up while the sheet is still travelling — the reported
     "white screen immediately". It also made Cancel unreliable: the focusout handler commits 120ms
     after the blur, so a slow tap on Cancel KEPT the staged items instead of dropping them. */
  const dn=document.getElementById("addDone");
  if(dn){ dn.onpointerdown=e=>e.preventDefault(); dn.onclick=()=>closeAddSheet(); }
  wireAddRows();
  wireAddEdit();
  wireAddSheetDrag();
}
// v1.36 item 10: reopening the search bar always starts blank — no leftover text from the last session.
function openAdd(){
  /* v1.54 item 3: tapping Add again inside the ~1.4s close drops the outgoing sheet on the spot;
     mountAddSheet() bails when #addBg still exists, so the reopen would otherwise adopt a node
     mid-retract. */
  if(_addClosing){ _addClosing=false; unmountAddSheet(); }
  addTab="reg"; addOpen=true; addStaged=[]; addFromCat=null; addEditId=null; addEditPrefix=""; addLastQuery=""; draftMain=""; _pinLast="";
  const y0 = window.scrollY||window.pageYOffset||0;   // v1.48: read it here, before anything can scroll the page
  if(curPageIdx()!==1){ gotoPage(1); }   // the add sheet belongs to the shop page, from wherever it was opened
  /* v1.47: lock AFTER the render. position:fixed on <body> collapses the document height, and doing
     that before the re-render painted let the collapsed page flash through as a blank frame.
     v1.49: there is no render here any more — mounting the sheet into <body> is what replaced it. */
  mountAddSheet();
  lockPageScroll(y0);
  /* v1.52 — the open is still staged, but the FOCUS is no longer part of the staging. iOS raises the
     keyboard only for a focus() that runs inside the task of a real user gesture; v1.50 deferred it by
     500ms, which discards that activation, so the caret landed in the field and the keyboard simply
     never came. (The sheet then dropped to the bottom edge 1.4s later — that was the no-keyboard
     safety net below doing its job.) Keyboard timing is not ours to schedule. What we can stage is
     everything else:
       t=0     reserve the keyboard strip, pin the sheet to its final geometry, and focus — the
               keyboard starts rising and the scrim starts fading in, while the sheet stays parked
               off the bottom edge, so the page dims rather than lurches.
       t=300ms the sheet is released and slides up over 1.1s into space already reserved for it.
     Pinning BEFORE the focus is what still stops iOS scrolling the visual viewport to hunt for the
     input: by the time it is focused it already sits above where the keyboard is going to be. */
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bg=document.getElementById("addBg");
  _botFloor = kbGuess();                 // reserve the keyboard strip before anything is measured
  _pinLast=""; _pinInstant=true; pinAddSheet();
  const deployNow=()=>{ const as=document.getElementById("addSheet");
    if(as){ void as.offsetHeight; as.classList.remove("parked"); as.classList.add("deploy"); } };
  if(reduce){
    if(bg) bg.style.opacity="";
    deployNow();
    const mi0=document.getElementById("mainInput"); if(mi0){ mi0.value=""; mi0.focus(); _addFocused=true; }
    return;
  }
  requestAnimationFrame(()=>{ if(bg && addOpen) bg.style.opacity="1"; });   // the background changes first
  /* SYNCHRONOUS — this line must stay in the gesture's own task. Do not wrap it in a timer, a promise
     continuation or an await; every one of those loses the user activation and the keyboard with it. */
  const mi=document.getElementById("mainInput"); if(mi){ mi.value=""; mi.focus(); _addFocused=true; }
  _addPhase2 = setTimeout(()=>{
    _addPhase2=null;
    if(!addOpen) return;
    deployNow();
    /* The floor is a PREDICTION. If no keyboard has actually turned up by the time the slide has
       finished — an iPad with a hardware keyboard, a desktop browser, a focus that was refused —
       give the reserved strip back, or the sheet sits stranded above a band of empty paper. */
    setTimeout(()=>{
      if(!addOpen || !_botFloor) return;
      const vv2 = window.visualViewport;
      if(vv2 && (window.innerHeight - vv2.height) > 120) return;   // the keyboard did arrive
      _botFloor=0; _pinLast=""; pinAddSheet();
    }, 1400);
  }, 300);
}

/* v2.57 item 6: the voice sheet, opened by the empty list's microphone. Recognition must start INSIDE the tap on iOS, so
   openVoice() and the sheet's own mic call voiceListen() synchronously from their click. Results update only the
   transcript (#voiceList, #voiceStatus) — no full render while speaking. The tick adds through Smart add when it is on. */
var voiceOpen=false, voiceText="", voiceInterim="", voiceOn=false, voiceRec=null;
function voicePhrases(){ return (voiceText + (voiceInterim ? (voiceText ? ", " : "") + voiceInterim : ""))
  .split(/,|\s+(?:and|et)\s+/i).map(x=>x.trim()).filter(Boolean); }
function voiceListHTML(){
  const rows = voicePhrases().map(ph=>`<div class="voicerow"><span class="voiceico" aria-hidden="true">${itemIcon(ph, guessCat(ph)||"others")}</span><span>${esc(ph)}</span></div>`).join("");
  return rows + (voiceOn ? `<div class="voicerow voiceskel" aria-hidden="true"><span class="voiceico"></span><span class="voicebar"></span></div>` : ""); }
var voiceWhy = "";   // v2.59 why the phone stopped listening (its own error code)
function voiceStatusText(){ return voiceOn ? t("Listening…") : voiceWhy ? tf("Paused ({why}) — tap the microphone to continue", { why:voiceWhy }) : t("Paused — tap the microphone to continue"); }
function voiceUpdate(){ const l=document.getElementById("voiceList"); if(l) l.innerHTML=voiceListHTML();
  const st=document.getElementById("voiceStatus"); if(st) st.textContent=voiceStatusText();
  const sh=document.querySelector(".voicesheet"); if(sh) sh.classList.toggle("on", voiceOn); }
function voiceListen(){ const SR = speechRecognitionCtor(); if(!SR) return false;
  const r = new SR(); voiceRec = r;
  r.lang = appLang==="fr" ? "fr-FR" : (navigator.language||"en-AU"); r.continuous = true; r.interimResults = true;
  r.onresult = e => { let interim="";
    for(let i=e.resultIndex; i<e.results.length; i++){ const res=e.results[i]; const tx=(res[0].transcript||"").trim();
      if(res.isFinal){ if(tx) voiceText = voiceText ? voiceText + ", " + tx : tx; } else interim += res[0].transcript; }
    voiceInterim = interim.trim(); if(voiceText || voiceInterim) setMicDenied(false); voiceUpdate(); };
  r.onerror = ev => { if(ev.error==="not-allowed" || ev.error==="service-not-allowed"){ voiceStop(); micRefused(); return; }
    if(ev.error && ev.error!=="no-speech" && ev.error!=="aborted") voiceWhy = String(ev.error).slice(0,40); };   // v2.59: the phone's reason, shown when it pauses
  r.onend = () => { if(voiceRec!==r) return;
    if(voiceOpen && voiceOn){ try{ r.start(); }catch(e){ voiceOn=false; voiceUpdate(); } } };
  r.start(); return true; }
function voiceStop(){ voiceOn=false; const r=voiceRec; voiceRec=null;
  if(voiceInterim){ voiceText = voiceText ? voiceText + ", " + voiceInterim : voiceInterim; voiceInterim=""; }
  if(r){ try{ r.stop(); }catch(e){} } voiceUpdate(); }
/* v2.59 (the household): when the phone refuses the microphone, a help card with the steps — a web app cannot open the
   phone's Settings itself (only an App Store app can). The refusal is remembered (ml_micdenied), so the next tap shows the
   steps straight away; "Try again" still asks, inside the tap; the first words heard forget the refusal. */
var micHelpOpen=false, micHelpWhy="";   // var: render reads it at boot
/* v2.64: iOS refuses speech recognition to home-screen web apps, so the app records and Google writes (js/talkrec.js, on for everyone since O's
   choice of 27 December 2026). Where a person turned that off, or presses "Use the keyboard", the keyboard's own 🎤 (Apple's dictation) does it: a box
   that is already focused (keyboard up) with a hint pointing at that 🎤; return / Done sends the TEXT to Smart add. A store app replaces
   this with Apple's speech recognition (docs/native-app.md). */
var dictOpen=false, _dictCancel=false;
const TALK_APP = { get t(){ return t; }, get tf(){ return tf; }, get esc(){ return esc; }, get cap(){ return cap; }, get apiFetch(){ return apiFetch; }, lang:()=>appLang==="fr" ? "fr" : "en",
  icons:{ get mic(){ return MIC_SVG(30); }, get bin(){ return TRASH_SVG(19); }, tick:`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` },
  icon:(n, c)=>itemIcon(n, c), amt:w=>showAmt(w), has:n=>state.items.some(i=>!i.checked && (i.name||"").toLowerCase()===n.toLowerCase()), keyboard:()=>openDictation(),
  plain:x=>parseInput(x.replace(/\s+(and|et|then|puis)\s+/gi, ", ")).map(e=>({ name:e.name, note:"", qty:e.qty, baseQty:e.qty, sub:"", sel:true, category:e.cat || (knownEntry(e.name)||{}).cat || guessCat(e.name) || "others", weight:e.weight, baseWeight:e.weight })),
  async read(x){ if(!smartOn()) return null; onbSet(o=>{ o.smart=1; });   // null: the app splits the words itself (plain)
    const r = await apiFetch("/api/parse", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ text:x }) }); if(!r.ok) return null;
    const d = await r.json(); return d && Array.isArray(d.items) ? smartRows(d.items) : null; },
  add(rows){ const prev = snapState(), n = smartPutRows(rows); save(); render(); if(n) showUndo(prev, n===1 ? t("Added 1 item") : tf("Added {n} items", { n })); },
  edit(rows, i){ smartTo=""; smartOpen=true; smartLoading=false; smartStep=""; smartError=""; smartItems=rows; smartEdit=i; smartWOpen=null; smartCOpen=null; smartServings=null; smartTitle=""; smartFromPhoto=false; render(); } };   // js/talkrec.js
function useDictation(){ return isAppleMobile() && !isNativeApp(); }
function openDictation(){
  micHelpOpen=false; voiceOpen=false; dictOpen=true; _dictCancel=false; render();
  const b=document.getElementById("dictBox"); if(b){ b.focus(); } }   // synchronously, inside the tap: iOS raises the keyboard only then
function dictSheetHTML(){
  return `<div class="sheet-bg kbpin" id="dictBg"><div class="sheet dictsheet" role="dialog" aria-labelledby="dictT">
    <div class="voicehead">
      <span class="dictmark" aria-hidden="true">${KBD_MIC_SVG(34)}<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7l10 10M17 9v8H9"/></svg></span>
      <div class="voicettl"><div class="voicetitle" id="dictT">${t("Say what you need")}</div></div>
      <button class="voiceclose" id="dictClose" aria-label="${t("Close")}">×</button>
    </div>
    <textarea id="dictBox" class="dictbox" aria-label="${t("Say what you need")}" rows="3" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" placeholder="${t("e.g. “two litres of milk, butter, six eggs…”")}"></textarea>
    <button id="dictGo" style="width:100%;padding:13px;border-radius:14px;border:none;background:var(--btn);color:#fff;font-weight:800;font-size:15px">${smartOn() ? t("✨ Add with Smart add") : t("Add")}</button>
  </div></div>`; }
function dictSubmit(){
  if(!dictOpen) return;
  const b=document.getElementById("dictBox"); const text=((b&&b.value)||"").trim(); dictOpen=false; render(); if(!text) return;
  if(smartOn()) smartAddText(text);
  else stageAdds(()=>addEntries(text.replace(/\s+(and|et|then|puis)\s+/gi, ", "), null)); }
function micDenied(){ try{ return localStorage.getItem("ml_micdenied")==="1"; }catch(e){ return false; } }
function setMicDenied(on){ try{ if(on) localStorage.setItem("ml_micdenied","1"); else localStorage.removeItem("ml_micdenied"); }catch(e){} }
function micRefused(){ setMicDenied(true); voiceOpen=false; voiceOn=false; micHelpWhy="denied"; micHelpOpen=true; render(); }
function openVoice(force){
  if(useDictation()){ if(talkRecOn()) openTalk(TALK_APP); else openDictation(); return; }
  const SR = speechRecognitionCtor();
  if(!SR){ micHelpWhy="nosr"; micHelpOpen=true; render(); return; }
  if(!force && micDenied()){ micHelpWhy="denied"; micHelpOpen=true; render(); return; }
  voiceText=""; voiceInterim=""; voiceWhy="";
  try{ voiceListen(); }catch(e){ micRefused(); return; }
  micHelpOpen=false; voiceOpen=true; voiceOn=true; render(); }
function micHelpHTML(){
  /* v2.61: on an iPhone the steps cannot fix it — iOS refuses speech recognition to home-screen web apps — so the card
     offers what does work there: Siri (v2.60) and the keyboard's own microphone. The steps stay for other phones. */
  if(isAppleMobile() && !isNativeApp()) return `<div class="sheet-bg" id="micHelpBg"><div class="sheet" id="micHelpSheet" role="dialog" aria-labelledby="micHelpT">
    <div class="disp" id="micHelpT" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Speak with Siri instead")}</div>
    <div class="michint">${t("iPhone doesn't let apps on the home screen listen by themselves, whatever the settings. Two ways that work:")}</div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">
      <button id="micSiri" style="padding:13px;border-radius:14px;border:none;background:var(--btn);color:#fff;font-weight:800;font-size:15px">${t("Add with Siri")}</button>
      <button id="micKbd" style="padding:13px;border-radius:14px;border:2px solid var(--ink);background:transparent;color:var(--text);font-weight:700;font-size:15px">${t("Use the keyboard's microphone")}</button>
      <button id="micTry" style="padding:8px;border:none;background:transparent;color:var(--muted);font-weight:600;font-size:14px;text-decoration:underline">${t("Try the app's microphone again")}</button>
    </div>
  </div></div>`;
  const steps = [t("Open Settings › Apps › Safari (on older iPhones: Settings › Safari)."),
    t("Under Settings for Websites, tap Microphone and choose Allow."),
    t("In Settings › General › Keyboard, turn on Enable Dictation."),
    t("Close Market List completely (swipe it away), open it again, and tap Try again.")];
  return `<div class="sheet-bg" id="micHelpBg"><div class="sheet" id="micHelpSheet" role="dialog" aria-labelledby="micHelpT">
    <div class="disp" id="micHelpT" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Let the app hear you")}</div>
    <div class="michint">${micHelpWhy==="nosr" ? t("Voice input isn't switched on for this app yet. Check these steps:") : t("Your phone didn't let the app use the microphone. These steps fix it:")}</div>
    <ol class="michelp">${steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
    <div class="michint">${t("On Android: Settings › Apps › Chrome › Permissions › Microphone › Allow.")}</div>
    <div style="display:flex;gap:8px;margin-top:14px">
      <button id="micType" style="padding:13px 14px;border-radius:14px;border:2px solid var(--ink);background:transparent;color:var(--text);font-weight:700;font-size:15px">${t("Type instead")}</button>
      <button id="micTry" style="flex:1;padding:13px;border-radius:14px;border:none;background:var(--btn);color:#fff;font-weight:800;font-size:15px">${t("Try again")}</button>
    </div>
  </div></div>`; }
function voiceSheet(){
  return `<div class="sheet-bg" id="voiceBg"><div class="sheet voicesheet${voiceOn?' on':''}" role="dialog" aria-label="${t("Speak now!")}">
    <div class="voicehead">
      <button class="voicemic" id="voiceMic" aria-label="${voiceOn?t("Stop listening"):t("Start listening")}">${MIC_SVG(30)}</button>
      <div class="voicettl"><div class="voicetitle">${t("Speak now!")}</div><div class="voicestatus" id="voiceStatus" role="status">${voiceStatusText()}</div></div>
      <button class="voiceclose" id="voiceClose" aria-label="${t("Close")}">×</button>
    </div>
    <div class="voicehint">${t("e.g. “two litres of milk, butter, six eggs…”")}</div>
    <div class="voicelist" id="voiceList">${voiceListHTML()}</div>
    <div class="voicebottom"><div class="voicewave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <button class="voicedone" id="voiceDone" aria-label="${t("Done")}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>
  </div></div>`; }
function wireVoice(){
  const mbg=app.querySelector("#micHelpBg"); if(mbg) mbg.onclick=e=>{ if(e.target===mbg){ micHelpOpen=false; render(); } };
  const mtr=app.querySelector("#micTry"); if(mtr) mtr.onclick=()=>{ openVoice(true); };   // asks again, inside the tap
  const msi=app.querySelector("#micSiri"); if(msi) msi.onclick=()=>{ micHelpOpen=false; siriOpen=true; render(); };   // v2.61
  const mkb=app.querySelector("#micKbd"); if(mkb) mkb.onclick=()=>{ openDictation(); };   // v2.64
  const dbx=app.querySelector("#dictBox");   // v2.64 the dictation sheet
  if(dbx){ dbx.onkeydown=e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); dictSubmit(); } };
    dbx.onblur=()=>{ setTimeout(()=>{ if(dictOpen && !_dictCancel){ const b=document.getElementById("dictBox"); if(b && b.value.trim()) dictSubmit(); } }, 250); }; }   // the keyboard bar's Done only blurs
  const dgo=app.querySelector("#dictGo"); if(dgo){ dgo.onpointerdown=e=>e.preventDefault(); dgo.onclick=()=>dictSubmit(); }
  const dcl=app.querySelector("#dictClose"); if(dcl){ dcl.onpointerdown=()=>{ _dictCancel=true; }; dcl.onclick=()=>{ dictOpen=false; render(); }; }
  const dbg=app.querySelector("#dictBg"); if(dbg){ dbg.onpointerdown=e=>{ if(e.target===dbg) _dictCancel=true; }; dbg.onclick=e=>{ if(e.target===dbg){ dictOpen=false; render(); } }; }
  const mty=app.querySelector("#micType"); if(mty) mty.onclick=()=>{ micHelpOpen=false; render(); openAdd(); };
  const mic=app.querySelector("#voiceMic");
  if(mic) mic.onclick=()=>{ if(voiceOn){ voiceStop(); mic.setAttribute("aria-label", t("Start listening")); return; }
    try{ if(voiceListen()){ voiceOn=true; voiceUpdate(); mic.setAttribute("aria-label", t("Stop listening")); } }catch(e){ voiceOn=false; voiceUpdate(); } };
  const cl=app.querySelector("#voiceClose"); if(cl) cl.onclick=()=>{ voiceStop(); voiceOpen=false; voiceText=""; voiceInterim=""; render(); };
  const dn=app.querySelector("#voiceDone"); if(dn) dn.onclick=()=>{ voiceStop(); const text=voiceText.trim();   // voiceStop folds what was still interim into voiceText
    voiceOpen=false; voiceText=""; voiceInterim=""; render();
    if(!text) return;
    if(smartOn()) smartAddText(text);
    else stageAdds(()=>addEntries(text, null)); }; }   // addEntries saves and renders

/* v2.56 item 5: dragging a Regular within its category (see regPress). The other tiles are hit-tested by their centres,
   measured once when the drag starts; the tile the dragged one would land before is outlined.
   v2.57 item 10: the same drag for any group of tiles — the tile, the event, the group, the tiles' selector and what to do
   with the new order (the elements, in order) on release. Regulars, items on the Shop page and lists in the lists sheet use it. */
function tileDragStart(b, e, group, sel, onCommit){ if(!group) return null;
  const tiles=[...group.querySelectorAll(sel)]; if(tiles.length<2 || !tiles.includes(b)) return null;
  const others=tiles.filter(x=>x!==b).map(x=>{ const r=x.getBoundingClientRect(); return { el:x, cx:r.left+r.width/2, cy:r.top+r.height/2, h:r.height }; });
  b.classList.add("regdrag"); b.style.touchAction="none";
  try{ b.setPointerCapture(e.pointerId); }catch(_){}
  return { b, others, to:tiles.indexOf(b), onCommit }; }
function tileDragMove(d, e, dx, dy){
  d.b.style.transform=`translate(${dx}px,${dy}px)`;
  const px=e.clientX, py=e.clientY;
  d.to = d.others.filter(r=>(r.cy < py - r.h/2) || (Math.abs(r.cy-py) <= r.h/2 && r.cx < px)).length;
  d.others.forEach((r,i)=>{ r.el.classList.toggle("regdropb", i===d.to); r.el.classList.toggle("regdropa", d.to===d.others.length && i===d.others.length-1); }); }
function tileDragEnd(d, commit){
  d.b.classList.remove("regdrag"); d.b.style.transform=""; d.b.style.touchAction="";
  d.others.forEach(r=>r.el.classList.remove("regdropb","regdropa"));
  if(!commit || !d.onCommit) return;
  const els=d.others.map(r=>r.el); els.splice(d.to, 0, d.b);
  d.onCommit(els); }
function regDragStart(b, e){ return tileDragStart(b, e, b.closest(".rgbox"), `[data-regk][data-regcat="${CSS.escape(b.dataset.regcat||"")}"]`, els=>{
  const now=Date.now();
  els.forEach((el,i)=>{ const p=el.dataset.regk.split("|"), cat=p.pop(), name=p.join("|");
    const en=regFind(name, cat, el.dataset.regNote||"");   // v2.68: the note is part of a Regular's key
    if(en && en.pos!==i){ en.pos=i; en.ts=now; } });
  save(); render(); }); }
const regDragMove = tileDragMove;
function regDragEnd(d, commit){ tileDragEnd(d, commit); }
/* v2.57 item 10a: an item drags only within a row whose tiles are all unticked items of one category (never in the flat
   AI-order view, where categories mix); release numbers that row's `pos` 0..n-1 */
function itemDragStart(b, e){ const group=b.closest(".pills"); if(!group) return null;
  const ids=[...group.querySelectorAll("[data-pill]")].map(x=>x.dataset.pill);
  const its=ids.map(id=>state.items.find(i=>i.id===id));
  if(its.some(i=>!i || i.checked) || new Set(its.map(i=>catShown(i.cat))).size!==1) return null;
  if(group.querySelector(".urgent-dup")) return null;
  return tileDragStart(b, e, group, "[data-pill]", els=>{ const now=Date.now();
    els.forEach((el,i)=>{ const it=state.items.find(x=>x.id===el.dataset.pill); if(it && it.pos!==i){ it.pos=i; it.ts=now; markDirty(it.id); } });
    save(); render(); }); }

/* ---- press handling (tap vs long-press) ---- */
let pressTimer=null, longFired=false;
function pressStart(){ longFired=false; pressTimer=setTimeout(()=>{ longFired=true; vibrate(10); },450); }
function pressCancel(){ clearTimeout(pressTimer); }

/* ---- rendering ---- */
const app = document.getElementById("app");
slideBoot(SLIDE_APP);
regsBoot(REGS_APP);
const esc = s => String(s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* v2.10: the zoomer is scaled with a transform, which does not change layout height, so .zoomwrap
   (overflow:hidden) is given the scaled height by hand. That number went stale whenever the content grew
   after it was taken — fonts or images arriving late, a long History, a section opened — and the bottom
   of Settings was clipped where nobody could scroll to it. A ResizeObserver keeps it current. */
/* v2.10: measured to the zoomer's bottom edge, so whatever sits above it inside the wrap (the cart) counts too */
function zoomWrapH(z, zw){ return Math.ceil(Math.max(0, z.getBoundingClientRect().bottom - zw.getBoundingClientRect().top)); }
let _zoomRO=null, _zoomEl=null;
var _cartWasShown=false;   // v2.12 var, not let: render() can run before this line is reached
var _tillTopShown=false;   // v2.93 the till panel slides down on its first appearance only (var for the same reason)
function watchZoomer(z){ if(!z || typeof ResizeObserver==="undefined" || _zoomEl===z) return;
  if(_zoomRO) _zoomRO.disconnect(); _zoomEl=z;
  _zoomRO=new ResizeObserver(()=>{ if(!z.isConnected) return; const zw=z.parentElement; if(zw) zw.style.height=zoomWrapH(z, zw)+"px"; });
  _zoomRO.observe(z); }
/* v3.29: where a fixed bar's bottom edge is, from layout only — immune to the iPhone's stale rect during a scroll clamp */
function fixedBottom(el){ const cs=getComputedStyle(el), tr=cs.transform;
  let ty=0; try{ if(tr && tr!=="none") ty=new DOMMatrixReadOnly(tr).m42; }catch(e){}
  return Math.max(0, (parseFloat(cs.top)||0) + el.offsetHeight + ty); }
/* v3.74: how far a bar fixed to the foot of the screen reaches up, from layout only: its CSS bottom, its height, its own shift */
function navTopUp(el, h){ if(!h) return 0; const cs=getComputedStyle(el), tr=cs.transform;
  let ty=0; try{ if(tr && tr!=="none") ty=new DOMMatrixReadOnly(tr).m42; }catch(e){}
  return Math.max(0, Math.ceil((parseFloat(cs.bottom)||0) + h - ty)); }
var _toastTopFor = null;   // v3.43: the message --toasttop was set for (var: syncZoomHeight can run at boot)
function syncZoomHeight(){ const z=document.getElementById("zoomer"); const bb=document.getElementById("bottomnav"); const tf=document.getElementById("topfix");
  const zw=z?z.parentElement:null;
  /* v1.78: the BOTTOM edge, not the height. What the content has to clear is where the bar actually
     ends, and --topy moves the bar down the screen without changing how tall it is — measured by height
     alone the content would slide under a bar the user had nudged down. The rect is post-transform, so
     the bottom edge already carries the offset. Clamped at 0 for a bar pulled up off the top. */
  /* v3.29: the header's bottom edge from its own layout (CSS top + height + the --topy shift), not getBoundingClientRect.
     An iPhone that has just clamped the scroll — a tap that shortened the page while it was scrolled down (folding the
     Regulars, Save to Regulars) — reports a fixed element's rect several hundred px too low for that moment; measured then,
     the list was pushed down by the error and stayed there (the household's screenshots, a blank band above the tiles). */
  if(zw && tf){ const tb=fixedBottom(tf); 
    const whp=document.getElementById("whPan"); if(whp) whp.style.top = Math.ceil(tb) + "px";   // v4.06 "Which shop?"
    const ttp=document.getElementById("tillTop"); if(ttp) ttp.style.top = Math.ceil(tb) + "px";   // v2.93 under the header
    /* v3.24: and under the till panel when it shows — it is fixed, so without this the list's first row sat beneath it
       (taller tiles used to start just below it by luck; the square ones did not) */
    zw.style.marginTop = (Math.ceil(tb) + (ttp ? ttp.offsetHeight : 0)) + "px";
    /* v2.29: a card at the top of the list ("Got the receipt?", the 10% shop…) was covered by the Undo message after Save to
       Regulars. The message drops to just below any card that sits where it would. */
    let tt = Math.ceil(tb) + 10;
    document.querySelectorAll(".installcard, .shopnow, #tillTop").forEach(c=>{   /* v3.39: and the till panel's own box (its padding sat 3px under the message) */ const r=c.getBoundingClientRect(); if(r.height && r.top < tt + 70 && r.bottom > tt - 4) tt = Math.max(tt, Math.ceil(r.bottom) + 8); });
    if(!(toast && _toastTopFor === toast)) document.documentElement.style.setProperty("--toasttop", tt + "px");   // v3.43: the same message keeps its place
    _toastTopFor = toast || null; }
  /* v3.74 (the household's Screen log: the "+" 47, 84 or 498px too high). What floats above the bottom bar used to be given a
     place worked out from two readings, the window's height and where the bar was on the screen. An iPhone does not change
     both at once: while the keyboard, the app switcher or a turn of the phone changes the screen, one is already new and the
     other still old, and the difference was written down as a height, which stayed. Now the stylesheet puts each of them on
     the bar (see --navh in app.css), from the bar's own height, which none of those change; only that height is told here. */
  const bbH = bb ? bb.offsetHeight : 0, navH = bb ? navTopUp(bb, bbH) : 0;   // v1.12 floating nav: how far its top edge is above the foot of the screen
  if(bbH) document.documentElement.style.setProperty("--navh", bbH + "px");
  const qb=document.getElementById("qbanner");
  const qbH = qb ? qb.getBoundingClientRect().height : 0;
  /* v1.43 item 1: the search pill used to be pushed up whenever the in-cart bar appeared, so the one
     control you aim at while shopping jumped under your thumb. Invert the stack — the pill is anchored
     just above the nav and never moves; the in-cart bar stacks ABOVE it instead. Hence the fab is
     positioned and measured FIRST, and the checked bar's bottom is derived from it. */
  const fabw=document.getElementById("shopAddFabWrap"); if(fabw) fabw.style.bottom = "";   // v3.74: its place is the stylesheet's
  const fabH = fabw ? fabw.getBoundingClientRect().height + 12 : 0;   // v1.29 reserve room so the last rows clear the shop search pill
  /* v3.93: the cart and its Done stand above the bottom bar (and above the wide Add items button, for who keeps it). The stylesheet puts them
     on the bar, as v3.74 asks; only the button's height is told. The list leaves room for the row, not for the cart when it is open. */
  const cb=document.getElementById("checkedbar"), cbf=cb && cb.querySelector(".checkedfoot");
  if(cb) cb.style.setProperty("--over", Math.ceil(fabH + 10) + "px");
  const cbH = cbf ? cbf.offsetHeight + 12 : 0;
  /* v4.06 (O: "This screen doesn't look good"): the names of the last row showed through between the bars. The page fades into its own background
     before it reaches them (.barfade). Its place is the stylesheet's; what stands on the bar is told here, and the last row clears the fade too. */
  const fade = document.querySelector(".barfade") ? 34 : 0;
  document.documentElement.style.setProperty("--fadeo", Math.ceil(fabH + cbH) + "px");
  /* v1.80: the strip of your own tiles stacks ABOVE the search pill, positioned the same way every
     other piece of floating chrome is — measured after the pill so the two can never overlap, and its
     height added into the trailing clearance so the last row can still be scrolled clear of it. */
  const utw=document.getElementById("utiles"); if(utw) utw.style.setProperty("--over", Math.ceil(fabH + cbH + 10) + "px");
  const utH = utw ? utw.getBoundingClientRect().height + 10 : 0;
  /* v1.43 item 2: the toast's CSS bottom is a fixed 92px, which lands it on top of the search pill.
     Once the real heights are known, lift it above everything that floats. CSS keeps the fallback. */
  /* v2.13: messages sit under the top banner now (--toasttop, set above); the old bottom stacking is gone */
  /* v1.54 item 1: the trailing constant was a flat 24px of breathing room under the last row. It is
     the "Bottom" page margin now — everything before it is clearance the floating chrome genuinely
     needs, which is why the setting is added rather than substituted. */
  if(z){ z.style.paddingBottom = Math.ceil((navH + cbH + qbH + fabH + utH + fade)/dens() + numVal("padb")) + "px";
    if(zw) zw.style.height = zoomWrapH(z, zw) + "px";
    watchZoomer(z); }
  applyKb(); }
/* v1.84: a bottom sheet with a field in it is pinned to the LAYOUT viewport, so the keyboard opens
   straight over it. visualViewport reports what is actually still visible; sitting the sheet on top of
   that strip — and capping its height to it — is all these sheets need. `.sheet-bg.kbpin` opts in, so
   the add sheet's own far more elaborate pinning (pinAddSheet) is untouched. */
var _kbSheetBot = 0;   // v2.29: the sheet's keyboard offset while one of its fields is focused. var: boot-order rule
function pinKbSheet(){
  const vv = (typeof window!=="undefined") ? window.visualViewport : null;
  document.querySelectorAll(".sheet-bg.kbpin > .sheet").forEach(s=>{
    if(!vv){ s.style.transform=""; s.style.maxHeight=""; return; }
    if(s.classList.contains("rpage")){ pinKbPage(s, vv); return; }
    const raw = Math.max(0, Math.round(window.innerHeight - (vv.offsetTop + vv.height)));
    /* v2.29: while a field in the sheet has focus, iOS's suggestion bar comes and goes with each word — the keyboard
       grows and shrinks by ~45px and the sheet bobbed up and down with it. Hold the higher position for small drops;
       a real close (a big drop, or focus leaving) still lets it down. */
    const inSheet = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest(".sheet-bg.kbpin"));
    const bot = (inSheet && _kbSheetBot > 0 && raw < _kbSheetBot && raw > _kbSheetBot - 90) ? _kbSheetBot : raw;
    _kbSheetBot = inSheet ? bot : 0;
    s.style.transform = bot>1 ? "translateY(-"+bot+"px)" : "";
    s.style.maxHeight = bot>1 ? Math.max(200, Math.round(vv.height - 24))+"px" : "";
  });
}
/* v3.82 (O: "While editing recipe in yours, the screen is jumping everywhere, not steady"): a page that fills the screen is held by its TOP, which
   is where its words hang from. It was placed as the small sheets are, from the keyboard up and 24px short of the screen: the words
   went down 24px as the keyboard came, and up and down with every change of the keyboard's height (the suggestion bar, one field to the next).
   Now the top stays at the top of what is visible, however far iOS has moved the view, and only the foot comes up. The foot does not
   follow the suggestion bar either, focus or no focus; the page's own colour is under it (app.css, .rpage.kbup). */
var _kbPageH = 0, _kbPageWas = +localStorage.getItem("ml_kbh") || 0, _kbPageWin = null;   // the keyboard's height as the page is drawn for it, and as last seen (0: never); the window at its tallest. var: boot-order rule
function pinKbPage(s, vv){
  const all = window.innerHeight, raw = Math.max(0, Math.round(all - vv.height)), up = raw > 120;
  const kb = _kbPageH = up ? (raw < _kbPageH && raw > _kbPageH - 90 ? _kbPageH : raw) : 0, was = s.style.maxHeight, off = up ? Math.max(0, Math.round(vv.offsetTop)) : 0;
  s.classList.toggle("kbup", up);
  s.style.transform = up && kb !== off ? "translateY("+(off-kb)+"px)" : "";
  s.style.maxHeight = up ? Math.max(200, all-kb)+"px" : "";
  if(up && s.style.maxHeight !== was) pageField(s);
  if(up) _kbPageWas = raw;
  /* a field low on the page goes up before the keyboard comes, so iOS has nothing to move out of its way. Where the keyboard makes the window
     itself shorter, it is here once the window is well under its full height: then the field is only kept clear of the foot */
  if(!_kbPageWin || _kbPageWin.w !== window.innerWidth) _kbPageWin = { w:window.innerWidth, h:0, now:all };
  _kbPageWin.h = Math.max(_kbPageWin.h, all); const less = _kbPageWin.h - all > 120;
  if(!up && kbActive && less && _kbPageWin.now !== all) pageField(s); else if(!up && kbActive && !less && _kbPageWas) pageField(s, false, _kbPageWas);
  _kbPageWin.now = all;
}
let kbOffset=0, kbActive=false;
function applyKb(){ const bar=document.getElementById("botbar"); if(bar) bar.style.transform = kbOffset>1 ? `translateY(${-kbOffset}px)` : "";
  const as=document.getElementById("addSheet"); if(as){ as.style.setProperty("--kb", (kbOffset>1?kbOffset:0)+"px"); as.classList.toggle("kbup", kbOffset>1); }
  pinAddSheet(); pinKbSheet(); }
/* v1.38 item 3 — pin the add sheet to the VISUAL viewport.
   Why JS and not CSS: position:fixed is resolved against the LAYOUT viewport. When the keyboard opens,
   iOS scrolls the *visual* viewport to bring the focused input into view; the layout viewport doesn't
   move, so every fixed element (our sheet and its scrim) slides up off the top of the screen — that is
   precisely the reported bug (only the sheet's foot stayed visible, near the top). visualViewport
   .offsetTop reports how far iOS scrolled, so adding it back into an explicit `top` cancels the shift.
   Writing explicit top/height also sidesteps iOS's inconsistent dvh behaviour with the keyboard up. */
let _pinLast="";
/* v1.50: the sheet used to be sized only once a real keyboard had appeared, so the deploy started at
   one size and re-settled at another. The last measured keyboard strip is remembered instead and used
   as a FLOOR while the keyboard is still rising — the box opens at the size it will end at, and the
   keyboard rises into space that was already reserved. */
function kbGuess(){ const v=parseInt(localStorage.getItem("ml_kbh")||"0",10); return (v>=180 && v<=520) ? v : 336; }
let _botFloor=0;
/* v1.49: the burst of re-pins after focusin ([60,160,320,500]) each restarts the .34s transition, so
   the sheet visibly re-settled several times. The FIRST pin after mount is written with the
   transition off, so the sheet starts at the right size instead of animating in from a wrong one. */
let _pinInstant=false;
let _addPhase2=null;   // v1.50: the phase-2 timer, cancelled if the sheet is dismissed inside the 500ms window
/* v1.50: has the sheet ever held focus this session? Opening it hides the floating pill that the tap
   just focused, and hiding a focused element blurs it — which fires the v1.47 accessory-bar focusout
   rule and closed the sheet again ~120ms after it opened. That was invisible while focus moved into
   the sheet synchronously; with the staged open it lands 500ms later, far too late to save it. The
   auto-close is a "you finished typing" gesture, so it may only fire once typing has actually begun. */
let _addFocused=false;
/* v1.54 item 3: the staged close is running. Guards three things: a second endAddSheet() call
   landing in the middle of it (the accessory-bar blur handler fires one), pinAddSheet() re-pinning
   a sheet that is deliberately travelling off-screen, and a reopen racing the teardown. */
let _addClosing=false;
function pinAddSheet(){
  if(_addClosing) return;   // v1.54 item 3: the sheet is on its way out; leave its geometry alone
  const as=document.getElementById("addSheet"); if(!as){ _pinLast=""; return; }
  const bg=document.getElementById("addBg");
  const vv=(typeof window!=="undefined") ? window.visualViewport : null;
  if(!vv){ as.classList.remove("vvpin"); return; }             // no support → CSS fallback above
  /* v1.46: position:fixed on <body> stops the layout scroll, but iOS still scrolls the VISUAL
     viewport to reveal the focused input — that is the background visibly sliding up behind the
     scrim. Snap it back; the sheet is already sized to sit above the keyboard, so nothing is hidden.
     Only fires while offsetTop is non-zero, so it settles in one pass rather than looping. */
  /* v1.50: scrollTo does not update visualViewport.offsetTop synchronously, so everything measured
     below it in the same call was a frame stale — that stale value went onto the scrim's `top` and
     left an undimmed band of bare paper above it. That band IS the reported white flash. Snap back,
     then invalidate the cache and re-pin on the next frame with values that are actually current. */
  if(addOpen && vv.offsetTop > 0){ window.scrollTo(0,0); _pinLast=""; requestAnimationFrame(()=>{ if(addOpen) pinAddSheet(); }); }
  /* v1.50: `_botFloor` is the predicted keyboard strip, held from the moment we focus until a real
     keyboard is measured. Without it the first pins report bot=0 and the sheet deploys to the wrong
     resting place, then jumps when the keyboard lands. */
  const botRaw= Math.max(0, Math.round(window.innerHeight - (vv.offsetTop + vv.height)));
  const kbUp  = (window.innerHeight - vv.height) > 120;          // keyboard actually occupying space
  /* v1.50: learn this device's keyboard height so the NEXT open can reserve exactly the right strip.
     The floor is dropped BEFORE `bot` is computed — clearing it afterwards left this very call still
     using the prediction, and since nothing else fires a viewport event the estimate stuck for good. */
  if(kbUp && botRaw>180 && botRaw<520){ try{ localStorage.setItem("ml_kbh", String(botRaw)); }catch(e){} _botFloor=0; }
  const bot   = Math.max(botRaw, _botFloor);
  const gap   = Math.max(20, Math.round(vv.height*0.06));        // sliver of page left visible at the top
  const maxH  = Math.max(180, Math.round(vv.height - gap));
  /* v1.63 item 1: no minimum. v1.47 floored the sheet at 470px so that picking an item would not make
     it grow — the cost was a sheet that is mostly empty paper whenever the content is short, which
     covers the list you are adding to. The sheet is sized by its content now and `#addSheetBody`
     already scrolls once that content passes `maxH`, so expanding Category inside the panel scrolls
     rather than inflating the box. The jump v1.47 was avoiding is the honest consequence of a
     content-sized sheet. */
  const minH = 0;
  /* v1.40 item 1: the visualViewport resize/scroll handlers fire in bursts while scrolling. Re-writing
     identical geometry forces a layout every time, and that churn is what read as jerky scrolling
     and the sheet sliding about. Write only when something actually changed. */
  const key=bot+"|"+maxH+"|"+minH+"|"+kbUp+"|"+Math.round(vv.offsetTop)+"|"+Math.round(vv.height);
  if(key===_pinLast) return;
  _pinLast=key;
  const instant=_pinInstant; _pinInstant=false;
  const prevTrans=as.style.transition;
  if(instant) as.style.transition="none";
  as.classList.add("vvpin");
  /* v1.46: anchor the sheet's BOTTOM to the visual viewport's bottom and let it grow upward to fit
     its content, instead of forcing a near-full-screen height. The fixed height is what produced the
     large empty grey area above the search bar, and the "full height focus area" whenever the
     keyboard went away (blur) while the sheet stayed open. */
  /* v1.49: the box is CONTENT-sized again and sits directly above the keyboard. v1.47 stretched it to
     the screen bottom and padded it back up, which inflated it to nearly the full screen height — a
     paper rectangle that the deploy animation then swept across the display. The strip below is
     covered by #addUnder instead, which does not move. */
  as.style.top       = "auto";
  as.style.bottom    = bot + "px";
  as.style.height    = "auto";
  as.style.maxHeight = maxH + "px";
  as.style.minHeight = "";
  as.style.maxWidth  = "480px";
  const und=document.getElementById("addUnder");
  if(und){ und.style.height = bot + "px"; und.style.display = bot>0 ? "block" : "none"; }
  as.style.setProperty("--parkoff", bot + "px");   // v1.52: how far below the screen edge "parked" has to reach
  /* the content still has to sit above the keyboard — `bot` is exactly the keyboard+accessory height,
     so pad by it instead of moving the box up. With the keyboard down `bot` is 0 and the empty string
     hands the padding back to the CSS `calc(10px + env(safe-area-inset-bottom))`. This inline write is
     the authoritative one — `.addsheet.kbup` (driven by kbActive, which focusout clears) could go
     stale and is left in place only because applyKb still toggles it. */
  as.style.paddingBottom = bot > 0 ? "12px" : "";   // v1.49: the keyboard strip is #addUnder's job now; v2.37 (item 5): 12px of the sheet above the keyboard's bar
  /* v1.50: the scrim is no longer positioned from vv.offsetTop at all. It is a plain fixed layer that
     OVERDRAWS the viewport by 500px in each direction (see `.sheet-bg#addBg` in the CSS), so however
     far iOS scrolls the visual viewport there is never an uncovered strip of bare paper on screen.
     Writing an exact top was the thing that could be — and was — wrong by a stale frame. */
  if(bg){ bg.style.top=""; bg.style.height=""; }
  if(instant){ void as.offsetHeight; as.style.transition = prevTrans; }   // reflow before the transition comes back
}
function render(){
  _tileW = tileWidthNow();   // v3.24: once per render
  queueMicrotask(syncWakeLock);   // v2.16 keep-screen-on follows every change of page and cart
  prefsSchedule();   // v2.71: every settings change ends in a render — the one central place; it only arms a 4 s timer
  queueMicrotask(()=>{ try{ healStuck(); }catch(e){} });   // v2.29 (a microtask: after the module has finished loading)
  if(_colorPicking || slideBusy()) return;   // v4.11: a row under a finger stays where it is; js/slide.js draws again when it is let go
  const _still = sheetsBefore();   // v2.77: a sheet already open does not slide in again, keeps its scroll and does not shrink
  const _keep = placeBefore();     // v2.84: a Settings control that was tapped stays where it was on screen
  try{ renderInner(); } finally { sheetsAfter(_still); placeAfter(_keep); regHoldApply(); toastSteady(); }
  queueMicrotask(()=>{ try{ if(_booted) stylesSync(); }catch(e){ console.warn("[styles] sync", e); } try{ if(_booted) lookAllCheck(); }catch(e){} }); }   // v3.52: styles copied to every list; v3.41: a look given to every phone (in a microtask: _booted is a let declared further down)
/* v2.84 (the household: "the page keeps scrolling back after changing a value"). Settings redraws its whole page on every
   tap; Chromium's scroll anchoring hid the jump, but iOS Safari has none, so the page moved under the finger. The control
   tapped in Settings is remembered (by its data-* attributes, a capture-phase listener) for the render that tap causes,
   and the page is scrolled so that the same control sits where it was. Settings only (.optpage), and only for that tap.
   v3.32: the Shop page's Regulars too (placeSelector), and the correction is made again on the next frame (placeAfter) — the iPhone can move the page after the render. */
var _placeSel = null;
function placeSelector(el){
  /* v3.32: and the Shop page's Regulars (the household: "tapping on Regulars scrolls the page back to the top") — anchored on the
     category's label, which survives the redraw (a tapped Regular or idea is replaced by another tile) */
  if(el && el.closest && el.closest(".plansec")) return regsPlace(el);   // v4.11: the thing tapped itself, which stays where it is; from More groceries, its heading
  const b = el && el.closest && el.closest(".optpage button, .optpage [role=button]"); if(!b) return null;
  const attrs = [...b.attributes].filter(a => /^data-/.test(a.name)); if(!attrs.length) return b.id ? "#"+CSS.escape(b.id) : null;
  return attrs.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(""); }
/* v3.65 (O's ask, on the phone): in the iPhone's Home Screen app, a recipe's link (its picture, Link on the meal, on Tonight,
   on a library recipe, the picture in Recipes) asks first: open it in the app (iOS's own browser over the app) or in Safari.
   In a browser tab, and away from iPhone and iPad, it opens straight away as before. */
var linkAsk = "";
const LINK_ASK_SEL = "a.pppic[href], a.ppsrc[href], a.ptb[href]";
function linkAskOn(){ return isAppleMobile() && isHomeScreenApp(); }
function linkAskHTML(){ const u = linkAsk; let host = ""; try{ host = new URL(u).hostname.replace(/^www\./,""); }catch(e){}
  return `<div class="sheet-bg" id="lxBg"><div class="sheet" id="lxSheet" role="dialog" aria-label="${t("Open the recipe's page")}">
    <div class="disp" style="font-weight:800;font-size:18px;margin-bottom:2px">${t("Open the recipe's page")}</div>
    ${host ? `<p class="ppsub">${esc(host)}</p>` : ""}
    <a class="optaction lxgo" id="lxApp" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t("Open in the app")}</a>
    <a class="optaction lxgo" id="lxSafari" href="${esc(safariUrl(u))}">${t("Open in Safari")}</a>
    <button class="optaction" id="lxCancel">${t("Cancel")}</button>
  </div></div>`; }
function wireLinkAsk(){
  const bg = app.querySelector("#lxBg"); if(!bg) return;
  bg.onclick = e => { if(e.target===bg){ linkAsk=""; render(); } };
  const c = app.querySelector("#lxCancel"); if(c) c.onclick = () => { linkAsk=""; render(); };
  app.querySelectorAll(".lxgo").forEach(a => a.addEventListener("click", () => { setTimeout(() => { linkAsk=""; render(); }, 0); })); }   // the page opens first, then the sheet goes
try{ document.addEventListener("click", e => { const a = e.target && e.target.closest && e.target.closest(LINK_ASK_SEL);
  if(!a || !linkAskOn() || a.closest("#lxSheet")) return; const u = a.getAttribute("href")||""; if(!/^https?:\/\//i.test(u)) return;
  e.preventDefault(); e.stopPropagation(); linkAsk = u; render(); }, true); }catch(e){}
try{ document.addEventListener("click", e => { _placeSel = placeSelector(e.target); setTimeout(() => { _placeSel = null; }, 0); }, true);
  /* v3.32: a Regular acts on the finger lifting (pointerup: a hold edits it), before any click — so the press is remembered
     too, for the render that lift causes, and forgotten right after it */
  document.addEventListener("pointerdown", e => { _placeSel = placeSelector(e.target);
    if(_placeSel && e.target.closest && e.target.closest(".plansec")) regHoldStart(_placeSel); }, true);
  /* v3.41: the hold ends the moment the person scrolls the page themselves (not a scroll inside a sheet) */
  const regHoldEnd = e => { if(_regHold && !(e.target && e.target.closest && e.target.closest(".sheet, .sheet-bg"))) _regHold = null; };
  document.addEventListener("touchmove", regHoldEnd, { passive:true, capture:true });
  document.addEventListener("wheel", regHoldEnd, { passive:true, capture:true });
  document.addEventListener("pointerup", () => { setTimeout(() => { _placeSel = null; }, 0); }, true); }catch(e){}
/* v3.41 (the household: "when I press an item in Regulars, or edit one, the page scrolls up — keep me where I was"). v3.32 kept the
   tapped Regular's category in place for the render that tap caused; but more redraws follow — the save coming back from the
   server, the Edit item sheet opening and closing (on an iPhone a field in the sheet can scroll the page under it), the
   keyboard going away — and an iPhone has no scroll anchoring to absorb them. So a press in Regulars HOLDS that category's
   place on screen: every render for 2 s after it (and for as long as Edit item is open, then 2 s more) puts it back where it
   was, now, on the next frame and 300 ms later. Scrolling by hand ends the hold. */
/* v3.42 (the household: "after editing an item in Regulars, do not scroll up to the shopping list"): the hold was kept alive under
   Edit item only by redraws, so an edit longer than 2 s with nothing redrawn (typing a name or a note) came back expired and the
   page stayed where the phone had thrown it. Now the hold remembers the sheet was open (h.sheet) and its 2 s start when the sheet
   closes, however long it was open; and the keyboard going away (the visible area growing) puts the page back again. */
var _regHold = null;   // { sel, y, until, sheet, closed }. var: render() reads it at boot
/* v3.45 (the household: "when editing an item in the shopping list it shall also not scroll up after the edit"): the same hold
   for a list item opened in Edit item (a long press), anchored on its tile — and on a neighbour (alt), for when Delete
   takes the tile away. */
function regHoldStart(sel, alt){ const el = document.querySelector(sel); if(!el) return;
  const a = alt ? document.querySelector(alt) : null;
  _regHold = { sel, y:el.getBoundingClientRect().top, alt:a ? alt : null, ay:a ? a.getBoundingClientRect().top : 0, until:Date.now() + 2000 }; }
/* v3.58 (the household: "the list jumps to the top when I tick something"): a tick redraws the whole page and nothing kept the
   place. The same hold as Regulars, anchored on the tile next to the one ticked (that one leaves the list); for a tile ticked
   back out of the cart, on the first list tile under the bars. */
function tickHold(b){ try{ const vis = e => !!(e && e.dataset && e.dataset.pill && e.getClientRects().length), sel = e => `#zoomer [data-pill="${CSS.escape(e.dataset.pill)}"]`;
  const all=[...document.querySelectorAll("#zoomer [data-pill]")].filter(vis);
  if(!b.closest("#zoomer")){ const tf=document.getElementById("topfix"), lim=tf ? tf.getBoundingClientRect().bottom : 0;
    const first=all.find(e=>e.getBoundingClientRect().top >= lim); if(first) regHoldStart(sel(first)); return; }
  const nb = [b.nextElementSibling, b.previousElementSibling].find(e=>vis(e) && e.dataset.pill!==b.dataset.pill);
  const others = all.filter(e=>e.dataset.pill!==b.dataset.pill), i = all.indexOf(b);
  const other = nb || others.find(e=>all.indexOf(e)>i) || others[others.length-1];
  if(other) regHoldStart(sel(other));
  }catch(e){} }
function regHoldFix(h){ if(!h || _regHold !== h || editing) return; let el = document.querySelector(h.sel), y = h.y;
  if(!el && h.alt){ el = document.querySelector(h.alt); y = h.ay; } if(!el) return;
  const d = el.getBoundingClientRect().top - y; if(Math.abs(d) > 0.5) window.scrollBy(0, d); }
/* v3.45 (the household: "when pressing + on the same line as the category name, scroll so the category name is at the top of
   the screen"): the category's name goes just under the top bar, so its box and suggestions sit above the keyboard — and it
   is held there (the same hold) while the keyboard comes up and the suggestions redraw. A category near the end of a short
   page goes as high as the page lets it. */
function catAddTop(id){ const sel = `[data-add="${CSS.escape(id)}"]`, b = document.querySelector(sel), sec = b && b.closest("section.cat"); if(!sec) return;
  const bar = document.querySelector(".topfix"), top = (bar ? bar.getBoundingClientRect().bottom : 0) + 4;
  window.scrollBy(0, sec.getBoundingClientRect().top - top);
  regHoldStart(sel); const h = _regHold; if(!h || h.sel !== sel) return; h.closed = true;   // closed: the visible area changing (the keyboard) puts it back too
  const fix = () => regHoldFix(h); requestAnimationFrame(fix); setTimeout(fix, 300); setTimeout(fix, 700); }
function regHoldApply(){ const h = _regHold; if(!h) return;
  if(editing){ h.sheet = true; h.until = Date.now() + 2000; return; }   // under the sheet the page does not matter; it is put back when the sheet goes
  let closed = false; if(h.sheet){ h.sheet = false; h.closed = true; closed = true; h.until = Date.now() + 2000; }   // v3.42: the sheet has just closed
  if(Date.now() > h.until){ _regHold = null; return; }
  const fix = () => regHoldFix(h);
  fix(); requestAnimationFrame(fix); setTimeout(fix, 300);
  if(closed) setTimeout(fix, 700); }   // v3.42: once more after a sheet — only then (after a plain tap it would undo a scroll the app made, v331)
try{ if(window.visualViewport) window.visualViewport.addEventListener("resize", () => { const h = _regHold; if(h && h.closed && Date.now() <= h.until) regHoldFix(h); }); }catch(e){}   // v3.42: the keyboard going away, after Edit item
function placeBefore(){ if(!_placeSel) return null; const el = document.querySelector(_placeSel); return el ? { sel:_placeSel, top:el.getBoundingClientRect().top } : null; }
function placeAfter(k, again){ if(!k) return; const el = document.querySelector(k.sel); if(!el) return;
  const d = el.getBoundingClientRect().top - k.top; if(Math.abs(d) > 0.5) window.scrollBy(0, d);
  if(!again) requestAnimationFrame(() => placeAfter(k, true)); }   // v3.32: once more after the frame — the iPhone can clamp the scroll after the render
/* v2.77 (the household: "every time a selection is made the sheet jumps up and down"). Every render rebuilt the sheet, which
   replayed its slide-up animation, reset its scroll to the top and let it shrink when a list closed — the top edge moved
   each time. Now a sheet that was already open keeps still: no animation, the same scroll, and Edit item (#sheet) never
   gets shorter than it has been while it stays open.
   v2.79 (the household: "when the unit / category / location is tapped back, the sheet doesn't shrink back"): the floor
   holds only while the same lists are open — a pick keeps still, closing a list lets the sheet shrink to fit. */
var _sheetMinH = {}, _sheetMinK = {};
/* v3.00 (H4): Edit item redraws itself, not the page behind it. The sheet's own nodes stay (#sheetBg, #sheet — so no slide-in,
   the same scroll); inside, everything is replaced EXCEPT the chain of elements down to a field someone is typing in, whose
   attributes are refreshed and whose other children are replaced. So a tap on + while the note has the keyboard keeps it. */
function patchKeepFocus(oldEl, newEl){
  for(const a of [...oldEl.attributes]) if(!newEl.hasAttribute(a.name) && a.name!=="style") oldEl.removeAttribute(a.name);
  for(const a of [...newEl.attributes]) if(a.name!=="style" || !oldEl.classList.contains("sheet")) { if(oldEl.getAttribute(a.name)!==a.value) oldEl.setAttribute(a.name, a.value); }
  const act=document.activeElement, oc=[...oldEl.children], nc=[...newEl.children];
  const fi = (typingNow() && act!==oldEl && oldEl.contains(act)) ? oc.findIndex(c=>c===act || c.contains(act)) : -1;   // only a field being typed in is kept — a button that was just tapped is redrawn like the rest
  if(fi<0 || oc.length!==nc.length || oc[fi].tagName!==nc[fi].tagName){ oldEl.replaceChildren(...newEl.childNodes); return; }   // nothing to protect (or the shape changed)
  nc.forEach((n,i)=>{ if(i===fi){ if(oc[i]!==act) patchKeepFocus(oc[i], n); } else oc[i].replaceWith(n); }); }
function renderSheet(){ const sh=document.getElementById("sheet");
  if(!editing || !sh || !(editing.kind==="item" || editing.kind==="ba")){ render(); return; }   // the kinds editSheet() draws for a list item and a Regular
  const still=sheetsBefore(); const box=document.createElement("div");
  /* the note being typed stays in its field, so the chips are drawn without it — or its letters would show twice */
  const a=document.activeElement, typing = a && a.classList && a.classList.contains("ednotein") && sh.contains(a), full=editing.note;
  if(typing){ const w=a.closest(".ednotewrap"); editing.note=[...w.querySelectorAll(".ednotesel .catchip")].map(noteChipVal).join(", "); }
  try{ box.innerHTML=editSheet(); } finally { if(typing) editing.note=full; }
  const nsh=box.querySelector("#sheet"); if(!nsh){ render(); return; }
  try{ patchKeepFocus(sh, nsh); wireEditSheet(); } finally { sheetsAfter(still); } }
/* v3.14 (H4): any sheet redraws only itself — renderSheet's in-place patch, for a sheet given by its root id, the function that
   draws it and the function that wires it. The page behind is untouched; a field being typed in keeps its keyboard. When the
   sheet is not on screen (closed, or drawn by something else) it falls back to a full render(). Only for a tap whose change is
   drawn INSIDE that sheet — opening or closing a sheet, or anything the page shows (counts, tiles), still uses render(). */
function renderOnly(id, draw, wire){ const el=document.getElementById(id); if(!el){ render(); return; }
  const still=sheetsBefore(); const box=document.createElement("div"); box.innerHTML=draw();
  const n=box.querySelector("#"+id); if(!n){ render(); return; }
  try{ patchKeepFocus(el, n); wire(); } finally { sheetsAfter(still); } }
function renderTen(){ renderOnly("tenSheet", tenSheetHTML, wireTenSheet); }   // v3.15 (H4): the 10% shop
function sheetsBefore(){ const o = {};
  document.querySelectorAll(".sheet[id]").forEach(s => { o[s.id] = { top:s.scrollTop }; });
  return o; }
function sheetsAfter(o){ const seen = {};
  document.querySelectorAll(".sheet[id]").forEach(s => { seen[s.id] = 1; const was = o && o[s.id]; if(!was) { delete _sheetMinH[s.id]; delete _sheetMinK[s.id]; return; }
    s.style.animation = "none";
    if(s.id === "sheet"){ const k = [...s.querySelectorAll('.edcell[data-open="1"]')].map(c => c.dataset.row).join(",") + (s.querySelector('#edMore[aria-expanded="true"]') ? "|more" : "");   // v3.10: More opening or closing re-measures too
      if(_sheetMinK[s.id] !== k){ delete _sheetMinH[s.id]; s.style.minHeight = ""; _sheetMinK[s.id] = k; }   // v2.79: a list opened or closed — the sheet takes its new height
      const h = s.getBoundingClientRect().height; _sheetMinH[s.id] = Math.max(_sheetMinH[s.id] || 0, h); s.style.minHeight = _sheetMinH[s.id] + "px"; }
    s.scrollTop = was.top; });
  for(const k in _sheetMinH) if(!seen[k]) { delete _sheetMinH[k]; delete _sheetMinK[k]; } }
function renderInner(){
  ensureCats();
  if(!configured){ renderSetupNotice(); window.__mlRendered=true; return; }
  if(_invite){ app.innerHTML = inviteHTML(); wireInvite(); if(toast) app.insertAdjacentHTML("beforeend", `<div class="toast" id="toast"><span>${esc(t(toast))}</span></div>`); window.__mlRendered=true; return; }
  if(!me){ renderOnboarding(); window.__mlRendered=true; return; }
  try{ localStorage.setItem("ml_lastview3", String(curPageIdx())); localStorage.setItem("ml_lastviewt", Date.now()+"|"+planView); }catch(e){}   // v1.21 remember the page across restarts (item 5)
  occSync();   // v4.11
  if(optOpen || view==="plan") lowEnd();   // v4.08
  if(optOpen){ renderSettingsPage(); wireSettingsPage(); optBackTo(); window.__mlRendered=true; syncZoomHeight(); syncAddChrome(); return; }
  if(view==="plan"){ renderPlanTab(); wirePlanTab(); window.__mlRendered=true; syncZoomHeight(); syncAddChrome(); return; }
  if(!shopMode) shopMode=true;   // v1.15 Plan and Shop are one page now — the detail page is always the combined, shoppable list
  renderMain(); wire(); window.__mlRendered=true; syncZoomHeight();
  /* v1.49: the sheet is outside #app now, so a render while it is open must re-hide the page's
     floating pill itself — the templates can no longer be trusted to have done it. */
  syncAddChrome();
}

function renderSetupNotice(){
  app.innerHTML = `<div class="onb"><h1>Almost there<span class="dot">.</span></h1>
    <p>This app needs a free Firebase database to sync between phones. Open <b>index.html</b>, paste your Firebase config into the marked block near the top of the script, then redeploy. Full steps are in <b>README.md</b>.</p></div>`;
}

function renderOnboarding(){
  const cont = state.members.length ? `<div style="margin-top:24px">
      <div class="lbl-cap">Continue as</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
        ${state.members.map(m=>`<button class="namebtn" data-join="${esc(m)}">${esc(m)}</button>`).join("")}
      </div></div>` : "";
  const add = `<div style="margin-top:24px">
      <div class="lbl-cap">${state.members.length?"Or join as someone new":"Your name"}</div>
      <div class="joinrow"><input id="joinName" placeholder="Your name" /><button id="joinBtn">Join</button></div></div>`;
  app.innerHTML = `<div class="onb"><h1>Market List<span class="dot">.</span></h1>
    <p>One grocery list for the whole household, the same on every phone. Who's shopping?</p>
    ${cont}${add}
    <div class="share"><button class="sharebtn" id="joinLink">${t("Join with a link")}</button></div></div>${joinHTML()}`;
  app.querySelectorAll("[data-join]").forEach(b=>b.onclick=()=>join(b.dataset.join));
  const jb=app.querySelector("#joinBtn"), jn=app.querySelector("#joinName");
  if(jb) jb.onclick=()=>join(jn.value);
  if(jn) jn.onkeydown=e=>{ if(e.key==="Enter") join(jn.value); };
  const cl=app.querySelector("#joinLink"); if(cl) cl.onclick=joinOpen; wireJoin();
}

function sortList(list){ return list.slice().sort((a,b)=>{
  if(a.checked!==b.checked) return a.checked?1:-1;
  if(!a.checked){ const pa=typeof a.pos==="number", pb=typeof b.pos==="number";
    if(pa && pb && a.pos!==b.pos) return a.pos-b.pos;   // v2.57 item 10a: the order someone dragged them into
    if(!(pa && pb)){ const sa=a.starred?0:1, sb=b.starred?0:1; if(sa!==sb) return sa-sb;
      if(pa!==pb) return pa?-1:1; } }
  return a.name.localeCompare(b.name); }); }
function catIndexOf(catId){ const i=catList().findIndex(c=>c.id===catId); return i<0?999:i; }
function subIndexOf(it){ const c=CAT(it.cat); if(!c||!c.subs||!c.subs.length) return 0; const s=effectiveSub(it,c); const i=c.subs.findIndex(x=>x.id===s); return i<0?c.subs.length:i; }
function bySortKey(a,b){ const ca=catIndexOf(a.cat), cb=catIndexOf(b.cat); if(ca!==cb) return ca-cb; const sa=subIndexOf(a), sb=subIndexOf(b); if(sa!==sb) return sa-sb; return (a.name||"").localeCompare(b.name||""); }
/* v1.60: "Full" tiles wrote the category colour as an INLINE style, and an inline declaration beats
   the custom properties the six tile pickers set — so on Full, every one of Selected/Unselected
   background, border and text silently did nothing. Accent and Empty were fine, which is why this
   went unnoticed: they leave those three properties to CSS.
   A picker is an explicit instruction and has to win; the category colour is the FALLBACK for
   whichever of the three is still on Auto. This RESOLVES each colour and writes it out rather than
   omitting the declaration and hoping a stylesheet rule supplies it — the first attempt did omit,
   and broke the search-result strip, whose tiles carry neither .reg-in nor .reg-out and so matched
   no rule that could fill them back in. Resolving here works wherever a tile is drawn. */
/* v1.75 item 1: the row's step has to mean something when the picker is on AUTO too. On Auto a tile
   takes the CATEGORY colour — which is not a colour any picker chose, and is different for every
   category — so a stored hex could never describe it. A stored LEVEL can: it says "this surface, two
   steps lighter", whether the colour came from the picker or from the category, which is the only
   thing a row can act on there. shadeBy returns non-hex input unchanged, so the var() fallbacks some
   callers pass through here are safe. */
function catFill(catColor, sel){ return autoShade(sel ? "tilebg"  : "utilebg",  catColor); }
function catEdge(catColor, sel){ return autoShade(sel ? "tilebrd" : "utilebrd", catColor); }
/* v3.36 (the household: "with Auto, white text for every category as long as it fits the style"): a Full tile's Auto text is
   white on every category colour; only a fill so pale that white would vanish (a Calm pastel) keeps dark text. It used to switch
   to black at middle luminance, which put black on the fruit yellow and white on the rest. */
function onFill(hex){ const l=hexLum(hex); return (l!==null && l>0.62) ? "#000000" : "#FFFFFF"; }
function fullStyle(catColor, sel){
  if(sel){
    /* v1.65 item 2: the default text follows the fill instead of always being white. It always was
       white because the fill was always a full-strength category colour; with Calm now producing a
       genuine pastel (L≈0.8), white on it is unreadable. onAccent picks by luminance, so a dark fill
       still gets white and nothing changes for anyone not using Calm. */
    const fill = tileBgHex()||catFill(catColor,true);
    return `background:${fill};border:1.5px solid ${tileBrdHex()||catEdge(catColor,true)};color:${tileTxtHex()||onFill(fill)};--illbg:${fill};`;
  }
  /* an unselected tile is an OUTLINE in Full — transparent unless a background was picked. */
  /* v3.36 (the household): Auto outlines a Regular in grey — the palette's grey — not in its category's colour */
  return `background:${uTileBgHex()||"transparent"};border:1.5px solid ${uTileBrdHex()||ACCENTS.grey};color:${uTileTxtHex()||"var(--muted)"};--illbg:${uTileBgHex()||((typeof wall!=="undefined" && wall) ? "transparent" : "var(--paper)")};`;   // v2.63 item B: see-through over a wallpaper, as app.css body.haswall .pill.reg-out
}
/* v1.67 item 1: one rule for every scrap of text on a tile. A chosen tile-text colour owns the WHOLE
   tile — name, quantity and weight — because a "text colour" that leaves two of the three in the
   category colour is not a text colour. On **Auto** the old split stays, and that is the point of
   Auto: the meta takes the category colour (or, on a Full tile, whatever contrasts with the fill), so
   "2× 500g" reads as a qualifier on the name rather than part of it. */
/* v2.16: an amount printed in its category's colour must still be readable on its tile (4.5:1) — the yellow
   fruit amounts were 2.9:1. The colour moves toward black (toward white on a dark tile) only as far as it has
   to; the icons keep the category's true colour. */
const _readMemo = new Map();
function hexLum(h){ h=String(h).replace("#",""); if(h.length!==6) return null;
  const c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4));
  return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; }
function hexMix(h, t, k){ const a=String(h).replace("#",""), b=String(t).replace("#","");
  return "#"+[0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,"0")).join("").toUpperCase(); }
function readableOn(fg, bg){
  if(typeof fg!=="string" || !/^#[0-9a-fA-F]{6}$/.test(fg) || typeof bg!=="string" || !/^#[0-9a-fA-F]{6}$/.test(bg)) return fg;
  const key=fg+bg; if(_readMemo.has(key)) return _readMemo.get(key);
  const lb=hexLum(bg), toward = lb>0.35 ? "#000000" : "#FFFFFF";
  const cr=x=>{ const la=hexLum(x); return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05); };
  let out=fg; for(let k=0.05; k<=1.0001 && cr(out)<4.5; k+=0.05) out=hexMix(fg, toward, Math.min(1,k));
  _readMemo.set(key,out); return out; }
var _cardHexMemo = null;   // the theme's --card, read once per theme. var, not let: applyTheme() resets it at boot, long before this line runs
function tileGroundHex(sel){ const pick = sel ? tileBgHex() : uTileBgHex(); if(pick && /^#[0-9a-fA-F]{6}$/.test(pick)) return pick;
  if(!_cardHexMemo){ try{ _cardHexMemo=(getComputedStyle(document.body).getPropertyValue("--card")||"").trim().toUpperCase(); }catch(e){} }
  return _cardHexMemo; }
function metaCol(catColor, sel, full){
  const chosen = sel ? tileTxtHex() : uTileTxtHex();
  if(chosen) return chosen;
  if(!full) return autoShade(sel ? "tiletext" : "utiletext", catColor);
  /* an unselected tile in Full is an OUTLINE, not a fill — its text is muted, so its meta is too */
  if(!sel) return "var(--muted)";
  return onFill(tileBgHex()||catFill(catColor,true));   // v3.36
}
/* v2.34 (the household's item 8): sorting by Location at a shop, each tile shows its aisle number, top right — from the
   shop's own aisle map (the sign's number) or its built-in layout (r = aisle + 10). Counters (meat, produce…) and shops
   with neither show nothing; nor does any other sort. Set by the Shop page before it draws the tiles. */
var _aisleTags = false;   // var: boot-order rule
function aisleNo(it){ const st=activeStore(); if(!st || st.market || st.id==="home") return "";
  const am=shopMap(st.id);
  if(am){ const k=mapRank(am, it.name, it.cat); return (k>=0 && am[k].n) ? String(am[k].n) : ""; }
  if(!st.aisles || !st.naisles) return "";
  const r=aisleRankBase(it); return (r>=11 && r<=10+st.naisles) ? String(r-10) : ""; }
/* v3.24: THE TILE (docs/tile-spec.md) — every item tile on the Shop page and in the + sheet is built here, so it has one
   anatomy: the marks (top left), the amount (top right), then icon, name and note as one centred group. tileFit (js/tile.js)
   decides from the text alone whether the marks stack and whether the group starts below the corner band — nothing is
   measured but the row's width, once per render (_tileW). */
var _tileW = 0;   // var: boot-order rule
function tileWidthNow(){ const c=tileCols(largeCols()); if(dispBase()!=="large" || c<2) return 0;
  const z=document.getElementById("zoomer"), gap=Math.max(0, numVal("gapx"));
  /* the row itself, as the stylesheet sees it (100cqw of .pills); before the first draw, the screen less the page's sides */
  const row=z && z.querySelector(".pills"), zw = (row && row.clientWidth) ? row.clientWidth : Math.min(window.innerWidth||390, 480) / (dens() || 1) - numVal("padl") - numVal("padr");   // v3.29: the zoomer is the screen ÷ Text size wide, its sides inside it
  return Math.max(0, (zw - (c-1)*gap) / c); }
/* the amount's text on the category colour: white or the brand's ink, whichever reads better (WCAG contrast) — white on the
   fruit yellow was 2.95:1 (v2.16 set 4.5:1 as the floor)
   — and when neither reaches 4.5:1 (the meat red with white was 4.47), the pill is darkened a step at a time until white does */
function tilePill(hex){ let h=String(hex||"").replace("#",""); if(!/^[0-9a-f]{6}$/i.test(h)) return "";
  const L=x=>{ const v=[0,2,4].map(i=>{ const c=parseInt(x.slice(i,i+2),16)/255; return c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4); }); return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]; };
  const inkL=L("21351f"), w=x=>1.05/(L(x)+0.05), k=x=>(L(x)+0.05)/(inkL+0.05);
  if(k(h)>=4.5 && k(h)>w(h)) return "--tqty:#21351F;";
  for(let i=0; i<12 && w(h)<4.5; i++) h=[0,2,4].map(j=>Math.round(parseInt(h.slice(j,j+2),16)*0.94).toString(16).padStart(2,"0")).join("");
  return "--tqty:#fff;--tpill:#"+h+";"; }
function tileIcon(em, qcol, photo){ if(photo) return photo; if(!em) return "";
  return `<span class="pemoji" aria-hidden="true" style="color:${qcol}">${/^\s*</.test(em) ? em : `<span class="pei">${em}</span>`}</span>`; }
/* o: { cls, attrs, style, color, full, icon (markup), name, note, amt, marks:[{ k:"aisle"|"dot"|"star"|"tag"|"clock", h }] } */
function tileHTML(o){ const marks=o.marks||[], c=tileCols(largeCols());
  const fit=(dispBase()==="large" && c>=2) ? tileFit({ cols:c, W:_tileW, kinds:marks.map(m=>m.k).filter(k=>k!=="dot"), amt:o.amt, icon:!!o.icon, name:o.name, note:o.note, all:tileAll() }) : { stack:false, band:0 };
  const mk = marks.length ? `<span class="pmarks${fit.stack?' tstack':''}${fit.below?' tbelow':''}">${marks.map(m=>m.h).join("")}</span>` : "";
  const amt = o.amt ? `<span class="pill-meta"><span class="qty">${esc(o.amt)}</span></span>` : "";
  return `<button class="pill tile${o.cls?' '+o.cls:''}${o.full?' tfull':''}${o.note?' hasnote':''}${fit.noteLines===1?' tnote1':fit.noteLines===0?' tnote0':''}" ${o.attrs} style="--tcat:${o.color};${tilePill(o.color)}${fit.band?`--t-band:${fit.band}px;`:""}${fit.nameFs?`--t-name:${fit.nameFs}px;`:""}${o.style||""}">`
    + `${mk}${amt}${o.icon||""}<span class="pname">${esc(o.name)}</span>${o.note?`<span class="pnote">${esc(o.note)}</span>`:""}</button>`; }
function pillHTML(i, cat){
  // v1.37 item 5: a checked (in-cart) item renders EXACTLY like it does on the shop list — same
  // fill, same category edge, same meta colour. `.pill.done` then greys + strikes it, so it reads
  // as "bought" without collapsing into an anonymous empty tile.
  const checked=i.checked; const full=itemFill()==="full";
  const edge = cat.color;
  const qcol = metaCol(cat.color, true, full);
  // --edge carries the category colour so `.shop .pill.done` can keep it (the base `.pill.done`
  // rule forces border-left-color to grey with !important, which is what flattened cart tiles).
  const style = `--edge:${catEdge(cat.color, true)};` + (full ? fullStyle(cat.color, true) : itemFill()==="soft" ? softStyle(cat.color) : (itemFill()==="empty" ? `border-left:1.5px solid var(--line)` : `border-left:4px solid ${catEdge(edge, true)}`));
  /* v1.58 item 1: all three flags show on the tile now, not just the star. `starred` OR the urgent
     tag counts — the chip writes both, but an item saved before v1.58 has only `starred`. */
  const tg = Array.isArray(i.tags) ? i.tags : [];
  const urgent = !checked && (i.starred || tg.includes("urgent"));
  const mk = (svg,col,title,x)=>`<span class="pmark${x?' '+x:''}" style="color:${col}" title="${title}">${svg}</span>`;
  /* v1.77 item 1: the flags are one group, not three children. On a large tile the pill is a COLUMN,
     so three separate spans became three stacked lines — an item that is urgent AND discounted took
     two rows of the tile before its own name. Wrapped, they stay a row inside a column tile and are
     unchanged inside a row one. The saving dot goes in with them: it is the same kind of marker. */
  const em = itemIcon(i.name, i.cat);
  const ph = photoTile(i);   // v2.96 PHOTOS hook (a .pemoji.pphoto span)
  const nl = noteLine(i);   // v2.22 which shop, and the note
  const ai = (_aisleTags && !checked) ? aisleNo(i) : "";
  /* v3.24: the marks, in order — aisle, the saving dot, urgent, on sale, if convenient (the tile puts them top left) */
  const marks = [];
  if(ai) marks.push({ k:"aisle", h:`<span class="paisle" aria-label="Aisle ${esc(ai)}"><i aria-hidden="true">A</i>${esc(ai)}</span>` });
  const fresh = tripIsNew(i); if(fresh) marks.push({ k:"new:"+t("New"), h:`<span class="pnew">${t("New")}</span>` });   // v3.89
  if(dirtyIds.has(i.id)) marks.push({ k:"dot", h:`<span class="penddot" title="Saving…"></span>` });
  if(urgent) marks.push({ k:"star", h:mk(FLAG_STAR_SVG, full?'#fff':'#E8A91D', 'Urgent') });
  if(!checked && tg.includes("discount")) marks.push({ k:"tag", h:mk(FLAG_TAG_SVG,'currentColor',t("If on sale"),"ptag") });
  if(!checked && tg.includes("convenient")) marks.push({ k:"clock", h:mk(FLAG_CLOCK_SVG,'currentColor','If convenient') });
  return tileHTML({ cls:[checked?'done':'', urgent?'urgent-dup':'', i.id===lastPop?'justpop':'', fresh?'newin':''].filter(Boolean).join(" "), attrs:`data-pill="${i.id}"`, style, color:cat.color, full:full && !checked, icon: ph ? ph : tileIcon(em, qcol, ""), name:cap(tileName(i.name)), note:nl, amt:amtText(i.qty, i.weight?showAmt(i.weight):""), marks });
}
function pillRow(items, cat){ return `<div class="pills">${items.map(i=>pillHTML(i,cat)).join("")}</div>`; }
function pillsMixed(items){ return `<div class="pills">${items.map(i=>pillHTML(i, CAT(i.cat))).join("")}</div>`; }

function wireQuickPanel(){
  app.querySelectorAll("[data-qm-minus]").forEach(b=>b.onclick=()=>{ const it=state.items.find(i=>i.id===b.dataset.qmMinus); if(it){ it.qty=Math.max(1,(it.qty||1)-1); markDirty(it.id); save(); render(); } });
  app.querySelectorAll("[data-qm-plus]").forEach(b=>b.onclick=()=>{ const it=state.items.find(i=>i.id===b.dataset.qmPlus); if(it){ it.qty=(it.qty||1)+1; markDirty(it.id); save(); render(); } });
  app.querySelectorAll("[data-qm-weight]").forEach(b=>b.onclick=()=>{ const [id,w]=b.dataset.qmWeight.split("|"); const it=state.items.find(i=>i.id===id); if(it){ it.weight=w; markDirty(it.id); save(); render(); } });
  app.querySelectorAll("[data-qm-edit]").forEach(b=>b.onclick=()=>{ const it=state.items.find(i=>i.id===b.dataset.qmEdit); if(it){ quickEdit=null; editing={kind:"item", ...it}; render(); } });
}
// A26 — calmer category header + per-aisle progress bar, used only by the midnight/market/mono themes.
const CALM_THEMES = new Set(["light","dark"]);   // v1.39 all themes use the calm header
function calmHead(cat, done, total, collapsed, attr, entryOpen){
  const pct = total ? Math.round(done/total*100) : 0;
  // v1.38 item 6: show the category ICON when Category icons is on (every theme uses this header
  // since v1.28, so the icon was never rendered anywhere); fall back to the colour dot when off.
  const ic = catIcon(cat,16);
  /* v1.74 item 3: with no icon, the dot was a second thing saying what the label can say itself —
     so the dot goes and the LABEL takes the category's colour. `var(--cattext, …)` keeps the Category
     text picker winning when one is set; the category colour is only the fallback, exactly as
     everywhere else. With an icon, nothing changes. */
  return `<div class="chead" role="heading" aria-level="2"><button class="lbl catheadchip catcalm" ${attr}="${cat.id}">`
    +(ic ? `<span class="cemoji">${ic}</span>` : "")
    +`<span class="cname"${ic ? "" : ` style="color:var(--cattext, ${autoShade("cat", cat.color)})"`}>${esc(catLabel(cat))}</span>`
    +`<span class="cnum">${done}/${total}${collapsed?' ▸':''}</span></button>`
    +`<button class="plus" data-add="${cat.id}" style="${entryOpen?`background:${cat.color};color:#fff`:''}">${entryOpen?'×':'+'}</button></div>`
    +`<div class="cprog" aria-hidden="true"><i style="width:${pct}%;background:${cat.color}"></i></div>`;
}
/* v1.15 combined page — the "planning" section, shown below the shopping list. Your regulars
/* v2.56 item 5: Regulars a person has dragged into order carry a numeric `pos` and come first, in that order; the rest
   stay A–Z after them — so nothing moves until someone reorders a category. */
function regSortCmp(a,b){ const pa=typeof a.pos==="number", pb=typeof b.pos==="number";
  if(pa && pb) return (a.pos-b.pos) || a.name.localeCompare(b.name);
  if(pa) return -1; if(pb) return 1; return a.name.localeCompare(b.name); }
/* v4.11: a tap in More groceries keeps the thing in the regulars, no more than that. A phone that had Ideas off (a setting of v3.31, gone) starts with the part folded */
function moreOn(){ try{ return localStorage.getItem("ml_ideas")!=="0"; }catch(e){ return true; } }
function moreKeep(name, catId){ moveToBuyAgain([{ name, cat:catId, qty:1, weight:"", sub:"", note:"", where:"" }]); histLog("regadd", name); save(); render(); }
/* v1.74 item 1: adding straight into a category suggests what to add. `addMatches` already ranks
   exactly right for this — predicted-due first, then your regulars, then the dictionary — so this is
   that list filtered to the category being added to, which is the question actually being asked
   ("what goes in Fruit?"). Anything already on the list is dropped: this is a list of things to ADD.
   Wrapping chips, never a sideways scroller — see v1.66 for why that shape kept failing. */
function catSuggest(cat){
  const f=(draftCatText||"").trim().toLowerCase();
  const ms=addMatches(f).filter(m=>catShown(m.cat)===cat.id && !m.onId).slice(0,18);
  if(!ms.length) return "";
  return `<div class="catsug">${ms.map(m=>
    `<button class="catsugchip" data-catsug="${esc(m.name)}|${cat.id}"${m.ba ? ` data-catsug-reg="${esc(m.note||"")}"` : ""} style="border-color:${cat.color}">${esc(cap(m.name))}${(m.note||m.weight) ? `<span class="catsugnote">${esc([m.note, m.weight].filter(Boolean).join(" · "))}</span>` : ""}</button>`
  ).join("")}</div>`;
}
/* v1.74 item 1: wiring the suggestions is its own function because it happens twice — once when the
   page renders, and again every time they are rebuilt as you type. */
function wireCatSuggest(){
  document.querySelectorAll("[data-catsug]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ const p=b.dataset.catsug.split("|"), c=p.pop(), n=p.join("|");
      /* v3.37 (the household's screenshot: five "Yogurt" chips, no way to tell them apart): a Regular's chip shows its note (and
         amount), and adds THAT Regular — its note, amount and shop — not a bare name */
      if(b.dataset.catsugReg!==undefined) addFromRegular(n, c, b.dataset.catsugReg); else addEntries(n, c); render();
      const ci=document.querySelector("#catInput"); if(ci){ ci.focus(); grow(ci); } }; });
}
/* v1.74 item 1: the suggestions narrow as you type — and ONLY this block is rebuilt. A render would
   remove the focused textarea, and iOS drops the keyboard the instant that happens (v1.45), which is
   the whole reason the add sheet refreshes its body rather than the page. Same trick, smaller box. */
function refreshCatSuggest(){
  if(!catEntry) return;
  const cat=CAT(catEntry); if(!cat) return;
  const add=document.querySelector(".catadd"); if(!add) return;
  const box=document.querySelector(".catsug");
  const tmp=document.createElement("div"); tmp.innerHTML=catSuggest(cat);
  const next=tmp.firstElementChild;
  if(!next){ if(box) box.remove(); return; }
  if(box) box.replaceWith(next); else add.insertAdjacentElement("afterend", next);
  wireCatSuggest();
}
function renderMain(){ tripByPlace();   // v3.89
  const open = state.items.filter(i=>!i.checked).length;
  const done = state.items.filter(i=>i.checked).length;

  const anyOpen = catList().some(c=> state.items.some(i=>catShown(i.cat)===c.id) && !collapse.cats.includes(c.id)) || (state.buyAgain.length>0 && collapse.ba);
  const firstCatId = (catList().find(c=>state.items.some(i=>catShown(i.cat)===c.id))||{}).id;

  const buildCatBlocks = (flatWithin)=> catList().map(cat=>{
    const all = sortList(state.items.filter(i=>catShown(i.cat)===cat.id && listHere(i)));
    const list = all.filter(i=>!i.checked);   // checked items live in the Checked section now
    const collapsed = collapse.cats.includes(cat.id);
    const has = list.length>0;
    if(!has && !cat.custom && catEntry!==cat.id) return null;
    let pills = "";
    if(has && !collapsed){
      const unchecked = list;
      if(cat.subs && cat.subs.length && !flatWithin){
        pills = cat.subs.map(s=>{ const its=unchecked.filter(i=>effectiveSub(i,cat)===s.id);
          return its.length ? pillRow(its, cat) : ""; }).join("");
        const none = unchecked.filter(i=>!effectiveSub(i,cat));
        if(none.length) pills += pillRow(none, cat);
      } else {
        pills = unchecked.length ? pillRow(unchecked, cat) : "";
      }
    }
    const catAdd = catEntry===cat.id ? `<div class="catadd">
        <div class="inwrap"><textarea id="catInput" rows="1" placeholder="${esc(tf("Add to {x}", { x:catLabel(cat) }))}" style="border:2px solid ${cat.color}"></textarea><button class="clearbtn" id="catClear" aria-label="Clear">×</button></div>
        <button id="catAddBtn" style="background:${cat.color}">+</button></div>${catSuggest(cat)}` : "";
    const chipText = has ? '#fff' : 'var(--muted2)';
    const chipBg = has ? cat.color : 'transparent';
    const chipBorder = has ? cat.color : 'var(--line)';
    const chead = CALM_THEMES.has(theme)
      ? calmHead(cat, all.filter(i=>i.checked).length, all.length, collapsed, "data-cat", catEntry===cat.id)
      : `<div class="chead" role="heading" aria-level="2">
        <button class="lbl catheadchip" data-cat="${cat.id}" style="background:${chipBg};border:1.5px solid ${chipBorder};color:${chipText}">
          <span class="cemoji">${catIcon(cat,16)}</span>
          <span class="cname" style="color:${chipText}">${esc(catLabel(cat))}</span>
          ${has?`<span class="cnum" style="color:${chipText};opacity:.85">${list.length}${collapsed?' ▸':''}</span>`:""}
        </button>
        <button class="plus" data-add="${cat.id}" style="${catEntry===cat.id?`background:${cat.color};color:#fff`:''}">${catEntry===cat.id?'×':'+'}</button>
      </div>`;
    return `<section class="cat">${chead}${catAdd}${pills}</section>`;
  }).filter(Boolean);

  const checkedItems = state.items.filter(i=>i.checked);
  /* v2.00: closed until asked for. This drawer is a peek at what is already IN the cart, and it was
     opening itself on every visit — a translucent panel over the list you are still shopping, to show
     you things you have finished with. The one row underneath says how many there are, which is the
     part worth having at a glance. `===true` rather than `!==false` flips only the never-touched
     case: anyone who has opened it keeps it open, exactly as before. */
  const checkedOpen = collapse.checked===true;
  /* v2.10: a cart filled at a known store needs to know when you are somewhere else, whatever the sort —
     ensureLocCheck keeps its own two-minute cache, and autoFinishAt does the rest */
  if(state.items.some(i=>i.checked && i.checkedStore)) ensureLocCheck(); else lookIfAllowed();

  const pct = state.items.length ? Math.round(done/state.items.length*100) : 0;
  const disp = displayFor();
  const sm = sortRun();
  /* v1.64 item 2: with no Urgent section to put them in (v1.63 item 2), ungrouped lists lead with the
     urgent items instead. A STABLE partition — whatever order the chosen sort produced is preserved
     inside each half, so Location still walks the aisles and A-Z is still alphabetical, just with the
     urgent ones brought forward. */
  const isUrgent = i => !!(i.starred || (Array.isArray(i.tags)&&i.tags.includes("urgent")));
  const urgentFirst = list => list.filter(isUrgent).concat(list.filter(i=>!isUrgent(i)));
  _aisleTags = (disp!=="cat" && sm==="location" && locActive());   // v2.34 aisle numbers only while walking a shop by Location
  let bodyBlocks;
  if(disp==="cat"){ bodyBlocks = buildCatBlocks(!subOn); }                              // v1.23 Subcategory toggle controls sub-grouping
  else if(sm==="ai"){ ensureLocCheck(); const unchecked=state.items.filter(i=>!i.checked && listHere(i)).slice().sort(byAI);   // AI = accepted per-store check order
    // A25 item-level order, frozen at trip start (aiResetTrip) — learns per item, applies next trip, never reshuffles mid-shop
    bodyBlocks = [ `<section class="cat">${ unchecked.length ? pillsMixed(urgentFirst(unchecked)) : "" }</section>` ]; }
  else if(sm==="location"){ ensureLocCheck(); const useStore=locActive(); const cmp=useStore?byAisle:bySortKey;
    let unchecked=state.items.filter(i=>!i.checked && listHere(i)); const n0=unchecked.length;
    if(useStore) unchecked=unchecked.filter(storeShows);
    unchecked=unchecked.slice().sort(cmp);
    const hid=n0-unchecked.length;
    const note=(useStore && hid>0) ? `<div class="hint" style="margin:0 0 8px;text-align:left">${esc((activeStore()||{}).name||t("Market"))} · ${esc(t("fresh, meat & produce only"))} · ${hid===1?esc(t("1 other item hidden")):esc(tf("{n} other items hidden", { n:hid }))}</div>` : "";
    bodyBlocks = [ `<section class="cat">${note}${ unchecked.length ? pillsMixed(urgentFirst(unchecked)) : "" }</section>` ]; }
  else if(sm==="alpha"){ const unchecked=state.items.filter(i=>!i.checked && listHere(i)); bodyBlocks = [ `<section class="cat">${ unchecked.length ? pillsMixed(urgentFirst(sortList(unchecked))) : "" }</section>` ]; }
  else { const unchecked=state.items.filter(i=>!i.checked && listHere(i)).slice().sort(bySortKey); bodyBlocks = [ `<section class="cat">${ unchecked.length ? pillsMixed(urgentFirst(unchecked)) : "" }</section>` ]; }
  /* v1.62 item 2: Urgent is a lens over the list, not a category — it has to be at the top whether or
     not "Group by category" is on, and whichever sort is running. So it is rendered from the item
     list directly and the normal blocks are asked to leave those items out, rather than trying to
     teach every one of the five sort branches above about it. */
  /* v1.63 item 2: Urgent is only shown when the list is GROUPED BY CATEGORY. Ungrouped, the list is
     one flat run in a chosen order and a second lens over the top of it reads as a duplicate rather
     than as a section — the flag still shows on the tile either way. */
  const urgentAll = state.items.filter(i=>isUrgent(i) && listHere(i));
  const urgentItems = urgentAll.filter(i=>!i.checked);
  if(disp==="cat" && urgentItems.length){
    /* v1.63 item 2: the same header every other section draws (see calmHead) — same chip, same
       padding, same text size, same count and the same progress bar — so it lines up with the
       categories instead of sitting 9px proud of them. Amber stands in for the category colour. */
    const uCol="#E8A91D";
    const uCollapsed = collapse.cats.includes("__urgent");
    const uPct = urgentAll.length ? Math.round(urgentAll.filter(i=>i.checked).length/urgentAll.length*100) : 0;
    const uHead = `<div class="chead"><button class="lbl catheadchip catcalm urgentchip" data-urgentc="1">`
      + `<span class="cemoji">${FLAG_STAR_SVG}</span><span class="cname">${t("Urgent")}</span>`
      + `<span class="cnum">${urgentAll.filter(i=>i.checked).length}/${urgentAll.length}${uCollapsed?' ▸':''}</span></button></div>`
      + `<div class="cprog" aria-hidden="true"><i style="width:${uPct}%;background:${uCol}"></i></div>`;
    bodyBlocks = [`<section class="cat urgentsec${uCollapsed?' ucoll':''}">${uHead}${uCollapsed?"":pillsMixed(urgentItems.slice().sort(bySortKey))}</section>`].concat(bodyBlocks);
  }
  /* v2.22 R17: at a shop, what is for another shop folds into one section at the bottom, grouped by that shop */
  const elsewhere = awayStoreId() ? state.items.filter(i=>!i.checked && !listHere(i)) : [];
  if(elsewhere.length){ const groups={}; for(const i of elsewhere) (groups[i.where]=groups[i.where]||[]).push(i);
    const inner = elseOpen ? Object.keys(groups).map(w=>`<div class="elsehd">${esc(whereNames(whereIds({ where:w })).join(" "+t("or")+" ")||t("Another shop"))}</div>${pillsMixed(sortList(groups[w]))}`).join("") : "";
    bodyBlocks.push(`<section class="cat elsewhere"><button class="elsebtn" id="elseToggle" aria-expanded="${elseOpen?'true':'false'}"><span>${t("For other shops")}</span> <span class="cnum">${elsewhere.length}${elseOpen?' ▾':' ▸'}</span></button>${inner}</section>`); }
  /* v2.95: the urgent and "for other shops" sections are blocks of their own; the rest is the list */
  const isSec = (b, c) => b.startsWith(`<section class="cat ${c}`);
  const pbUrgent = bodyBlocks.filter(b => isSec(b, "urgentsec")).join("");
  const pbElse = bodyBlocks.filter(b => isSec(b, "elsewhere")).join("");
  const listBody = bodyBlocks.filter(b => !isSec(b, "urgentsec") && !isSec(b, "elsewhere")).join("");
  const cartDrop = done>0 && !_cartWasShown; _cartWasShown = done>0; if(cartDrop){ _cartDropping = true; _cartDropAt = Date.now(); }   // v2.12 slides down only when the first item goes in
  /* v2.93 (the household, parked at v2.72 item 5): the card and the receipt prompts drop down from under the top bar in one
     fixed panel, instead of sitting at the top of the list where they scrolled away. Not modal; gone when both are. */
  const tillInner = locChooseHTML() + shopAskHTML() + cardNudgeHTML();   // v3.39: the receipt prompt is the Receipt button beside the shop's name now; the card still drops from the top
  const tillTop = tillInner ? `<div class="tilltop${_tillTopShown?'':' drop'}" id="tillTop" role="region" aria-label="${t("At the till")}">${tillInner}</div>` : "";
  _tillTopShown = !!tillInner;
  /* v3.58: "at a shop" — a real shop that location found, or one picked by hand once the cart has something in it */
  const atShop = atRealShop(done);
  const low = lowPage(atShop, done);   // v4.08 the empty list's page, and while its tiles are being tapped
  const regAtShopFolded = atShop && state.buyAgain.length>0 && _regShopOpen !== (activeStore()||{}).id;
  const openHere = state.items.filter(i=>!i.checked && listHere(i)).length;
  const tripPct = Math.round(done/Math.max(1, done+openHere)*100);
  /* v3.93 (the household, from the top bar mock-ups: A): the cart and Done above the bottom bar, by the thumb, so the top bar is one row
     whatever is in the cart. A tap on the words opens the cart upwards; the line under them fills as the trip's items go in. */
  const checkedBar = done>0 ? `<div class="checkedbar shop${cartDrop?' drop':''}" id="checkedbar">
      ${checkedOpen?`<div class="checkedscroll"><div class="zoomer ${styl()}${lineList()?' linelist':''}${gridCols()?(' gridmode grid'+gridCols()):''}${(dispBase()==='large'&&largeCols()===0)?' largevar':''}${tileAll()?' tileall':''}" style="transform:scale(${dens()});transform-origin:top left;width:calc(100% / ${dens()})">${pillsMixed(checkedItems.slice().sort((a,b)=>(b.checkedAt||0)-(a.checkedAt||0)))}</div></div>`:""}
      <div class="checkedfoot">
        <button class="checkedbarhead" id="checkedHead" aria-expanded="${checkedOpen?'true':'false'}"><span class="chk-txt"><span class="chk-n">${tf("{a} of {b} in cart", { a:done, b:done+openHere })}</span>${(()=>{ const e=cartEstimate(); return e.priced ? `<span class="cartest">${tf("about {x}", { x:priceMoney(e.total) })}${e.priced<e.n?tf(" for {a} of {b}", { a:e.priced, b:e.n }):""}</span>` : ""; })()}</span><svg class="cbtri${checkedOpen?' open':''}" width="8" height="9.5" viewBox="0 0 8 9.5" aria-hidden="true"><path d="M1 .6 L7.4 4.75 L1 8.9 Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg></button>
        <button id="sweepBtn" class="sweepbtn sweepbanner">${t("Done")}</button>${/* v3.41 (the household): "Done", not "Save to Regulars" — it still saves the cart to Regulars */""}
      </div>
      <div class="tripprog" aria-hidden="true"><i style="width:${tripPct}%"></i></div>
    </div>` : "";
  app.innerHTML = `
    <div class="topfix" id="topfix">
      ${topRowHTML(open)}
    </div>
    ${tillTop}
    <div class="wrap ${shopMode?'shop':''}" role="main">
    <div class="zoomwrap"><div class="zoomer ${styl()}${lineList()?' linelist':''}${gridCols()?(' gridmode grid'+gridCols()):''}${(dispBase()==='large'&&largeCols()===0)?' largevar':''}${tileAll()?' tileall':''}" id="zoomer" style="transform:scale(${dens()});transform-origin:top left;width:calc(100% / ${dens()})">
      ${lockedHTML()}${newerDataHTML()}${tripLineHTML(state.items.filter(i=>listHere(i) && (disp==="cat" || sm!=="location" || !locActive() || storeShows(i))))}${pageBlocksHTML("shop", { "shop.notes": `${shoppingHTML()}${(()=>{ const lp=prefsCardHTML(), ins=installCardHTML();
          /* v3.58: at a shop, the messages for home (price comparison, duplicates, a new look, installing) wait until you are home */
          return noticeStackHTML(atShop ? [tenCardHTML(), (lp+ins) ? "" : (tillInner ? "" : onbCardHTML())] : [tenCardHTML(), cmpCardHTML(), mergeCardHTML(), lp, ins, (lp+ins) ? "" : (tillInner ? "" : onbCardHTML())]); })()}${low ? lowHTML() : ""}`.trim(), "shop.urgent":pbUrgent, "shop.list":(low ? (state.items.length ? `<h3 class="lowmine" role="status">${t("Your list")}</h3>${listBody}` : "") : finishedTripHTML(done, openHere) + (openHere>0 ? sortBarHTML() : "") + listBody).trim(), "shop.else":pbElse, "shop.regulars":(regAtShopFolded ? regShopFoldHTML() : regsHTML()).trim() })}
    </div></div>
  </div>
  ${(!addOpen && srchAlign()!=="bar")?`<div class="addpill-wrap" id="shopAddFabWrap"><button class="addpill" id="shopAddFab" aria-label="${t("Add items")}"><span class="addpill-in"><span class="addpill-plus" aria-hidden="true">+</span><span class="addpill-lbl">${t("Add items")}</span></span></button></div>`:""}${/* v1.36 item 4: search bar shows even on an empty list */""}
  <div class="barfade" aria-hidden="true"></div>${whichHTML()}
  ${bottomNav({planId:"planNav",planActive:false,cartId:"cartNav",cartActive:true,plus:plusOn()?"shopAddFab":"",plusName:t("Add items")})}${checkedBar}${userTilesHTML()}  ${finishOpen?finishSheet():""}
  ${listsOpen?listsSheet():""}${shareHTML()}${joinHTML()}
  ${fabMoveOpen?fabMoveSheet():""}
  ${listActOpen?listActSheet():""}
  ${newListOpen?newListSheet():""}
  ${voiceOpen?voiceSheet():""}${micHelpOpen?micHelpHTML():""}${smartOpen?smartSheet():""}${rcpt?rcptSheet():""}${MISS?MISS.html():""}${tenSheet?tenSheetHTML():""}${cmpOpen?cmpSheetHTML():""}${occHTML()}${givenHTML()}${changeOver()}${listAskHTML()}${shareHTML1()}${shopsHTML()}${spendOpen?spendSheetHTML():""}${amOpen?amSheetHTML():""}${shopPick?shopPickHTML():""}${priceDiagOpen?priceDiagHTML():""}${cardEdit?cardEditHTML():""}${cardShow?cardShowHTML():""}${stuckOpen?stuckHTML():""}${locDiagOpen?locDiagHTML():""}${rpt?rptSheet():""}${rst?rstSheet():""}${siriOpen?siriSheetHTML():""}${shareInOpen?shareInSheetHTML():""}${dictOpen?dictSheetHTML():""}${noListOpen?noListSheetHTML():""}
  ${editing?editSheet():(_editFoldKey="")}
  ${toast?`<div class="toast" id="toast"><span>${esc(t(toast))}</span>${toastAction?`<button id="undoBtn" class="undobtn">${esc(t(toastAction.label))}</button>${toastAction.more?`<button id="undoMore" class="undobtn">${esc(t(toastAction.more.label))}</button>`:""}`:""}</div>`:""}`;
}

function listActSheet(){ const a=getLists(); const idx=a.findIndex(x=>x.code===listActCode); const l=a[idx]||{};
  return `<div class="sheet-bg" id="listActBg"><div class="sheet" id="listActSheet">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${esc(l.name||t('List'))}</div>
    <div style="display:flex;gap:8px;margin-bottom:10px">
      <button class="optaction" id="laUp" style="flex:1;margin:0" ${idx<=0?'disabled style="flex:1;margin:0;opacity:.35"':''}>↑ ${t("Move up")}</button>
      <button class="optaction" id="laDown" style="flex:1;margin:0" ${idx>=a.length-1?'disabled style="flex:1;margin:0;opacity:.35"':''}>↓ ${t("Move down")}</button>
    </div>
    <button class="optaction" id="laRename">${t("Rename")}</button>
    <button class="optaction" id="laShare">${t("Share")}</button>
    <button class="optaction" id="laDup">${t("Duplicate list")}</button>
    <button class="optaction" id="laDelete" style="border-color:#C24A33;color:#C24A33">${t("Delete")}</button>
  </div></div>`;
}
/* v1.81: the switcher's "Create new list" can be tapped from the Shop page now, so the sheet it opens
   — and its wiring — can no longer live only on the Lists page. Same markup, same handlers, two callers. */
function wireNewListSheet(){
  const nlbg=app.querySelector("#newListBg"); if(nlbg) nlbg.onclick=()=>{ newListOpen=false; render(); };
  const nls=app.querySelector("#newListSheet"); if(nls) nls.onclick=e=>e.stopPropagation();
  const nln=app.querySelector("#newListName");
  if(nln){ nln.focus(); try{ nln.setSelectionRange(nln.value.length,nln.value.length); }catch(e){}
    nln.oninput=()=>{ newListDraft=nln.value; };
    nln.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); createNewListFromSheet(); } }; }
  const nlc=app.querySelector("#newListCreate"); if(nlc){ nlc.onpointerdown=e=>e.preventDefault(); nlc.onclick=createNewListFromSheet; }
}
/* v1.82: the switcher opens from the Shop page and the Plan page both, so its wiring lives in one
   function rather than inline in wire(). Same handlers, more than one caller. */
function wireListsSheet(){
  const fmBg=app.querySelector("#fabMoveBg"); if(fmBg) fmBg.onclick=e=>{ if(e.target===fmBg){ fabMoveOpen=false; render(); } };
  app.querySelectorAll("[data-fabalign]").forEach(b=>b.onclick=()=>{ fabMoveOpen=false; setSrchAlign(b.dataset.fabalign); });
  app.querySelectorAll("[data-fabside]").forEach(b=>b.onclick=()=>{ fabMoveOpen=false; pickAddSide(b.dataset.fabside); });
  const lsBg=app.querySelector("#listsBg"); if(lsBg) lsBg.onclick=()=>{ listsOpen=false; render(); };
  const lsS=app.querySelector("#listsSheetEl"); if(lsS) lsS.onclick=e=>e.stopPropagation();
  /* v1.83: tap picks the list, press-and-hold opens everything you can do to it.
     v2.57 item 10b: in this sheet a hold then a move drags the row among the lists (release reorders ml_lists); a hold
     without movement does nothing; the ⋯ opens the row's actions inline. The Lists page keeps its own action sheet. */
  app.querySelectorAll("[data-list]").forEach(b=>{ const code=b.dataset.list;
    let down=null, drag=null;
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointerdown=e=>{ if(e.target.closest && e.target.closest(".lp-more, .lp-share")) return; pressStart(); down={ x:e.clientX, y:e.clientY }; };
    b.onpointermove=e=>{ if(!down) return; const dx=e.clientX-down.x, dy=e.clientY-down.y;
      if(!drag){ if(!longFired || Math.hypot(dx,dy)<=8) return;
        drag=tileDragStart(b, e, b.closest(".listrows"), ".listpick", els=>{ const order=els.map(x=>x.dataset.list), a=getLists();
          const next=order.map(c=>a.find(x=>x.code===c)).filter(Boolean); a.forEach(x=>{ if(!next.includes(x)) next.push(x); });
          saveLists(next); render(); });
        if(!drag){ down=null; return; } }
      tileDragMove(drag, e, 0, dy); };
    b.onpointerleave=()=>{ if(!drag) pressCancel(); };
    b.onpointercancel=()=>{ pressCancel(); down=null; if(drag){ const d=drag; drag=null; tileDragEnd(d,false); } };
    b.addEventListener("touchmove", e=>{ if(down && longFired) e.preventDefault(); }, { passive:false });
    b.onpointerup=e=>{ pressCancel(); const wasDown=down; down=null;
      if(drag){ const d=drag; drag=null; tileDragEnd(d,true); return; }
      if(e.target.closest && e.target.closest(".lp-more, .lp-share")) return;   // v2.56 the ⋯ has its own tap
      if(!wasDown || longFired) return;   // v2.57: a hold without movement does nothing here
      switchList(code); };
    b.onkeydown=e=>{ if(e.target!==b) return;   /* Share and the ⋯ have their own */ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); switchList(code); } };
  });
  app.querySelectorAll("[data-list-more]").forEach(m=>{   // v2.57 item 10b: the row's ⋯ toggles its inline actions
    m.onpointerdown=e=>e.stopPropagation();
    m.onclick=e=>{ e.stopPropagation(); const c=m.dataset.listMore; listOptsCode = (listOptsCode===c ? null : c); render(); }; });
  app.querySelectorAll("[data-lo-rename]").forEach(x=>x.onclick=()=>listActRename(x.dataset.loRename));
  app.querySelectorAll("[data-lo-share]").forEach(x=>x.onclick=e=>{ e.stopPropagation(); listActShare(x.dataset.loShare); });
  app.querySelectorAll("[data-lo-member]").forEach(x=>x.onclick=()=>{ listOptsCode=null; shareOpen(x.dataset.loMember); });
  app.querySelectorAll("[data-lo-dup]").forEach(x=>x.onclick=()=>listActDup(x.dataset.loDup));
  app.querySelectorAll("[data-lo-delete]").forEach(x=>x.onclick=()=>{ listOptsCode=null; listActDelete(x.dataset.loDelete); });
  wireListActSheet();
  app.querySelectorAll("[data-list-up]").forEach(b=>b.onclick=()=>moveList(b.dataset.listUp,-1));
  app.querySelectorAll("[data-list-down]").forEach(b=>b.onclick=()=>moveList(b.dataset.listDown,1));
  app.querySelectorAll("[data-list-del]").forEach(b=>b.onclick=()=>delList(b.dataset.listDel));
  const nl=app.querySelector("#newList"); if(nl) nl.onclick=newListPrompt; const jl=app.querySelector("#joinLink"); if(jl) jl.onclick=joinOpen;
  wireNewListSheet();
  const rl=app.querySelector("#renameList"); if(rl) rl.onclick=renameList;
}
/* v1.83: the list-action sheet is reachable from the switcher's rows now, not just the Lists page's
   bubbles, so its wiring has to travel with it. Same handlers, two callers. */
function wireListActSheet(){
  const lbg=app.querySelector("#listActBg"); if(lbg) lbg.onclick=()=>{ listActOpen=false; render(); };
  const las=app.querySelector("#listActSheet"); if(las) las.onclick=e=>e.stopPropagation();
  const lar=app.querySelector("#laRename"); if(lar) lar.onclick=()=>listActRename(listActCode);
  const laup=app.querySelector("#laUp"); if(laup) laup.onclick=()=>moveList(listActCode,-1);
  const ladn=app.querySelector("#laDown"); if(ladn) ladn.onclick=()=>moveList(listActCode,1);
  const lash=app.querySelector("#laShare"); if(lash) lash.onclick=()=>listActShare(listActCode);
  const lac=app.querySelector("#laDup"); if(lac) lac.onclick=()=>listActDup(listActCode);
  const lad=app.querySelector("#laDelete"); if(lad) lad.onclick=()=>listActDelete(listActCode);
}
/* v2.57 item 10b: the list actions, by code — the action sheet and the lists sheet's inline panel share them */
function listActRename(code){ return renameListCode(code); }
function listActShare(code){ if(code!==listCode) switchList(code); listsOpen=false; shareList(); }
function listActDup(code){ return duplicateListCode(code); }
function listActDelete(code){ return delListUndo(code); }
function cap(s){ return s ? s.charAt(0).toUpperCase()+s.slice(1) : s; }
/* v2.10: a size word reads as a qualifier, so it goes after the thing it qualifies on a tile —
   "small can corn kernel" shows as "Can corn kernel small". Display only: the stored name, matching,
   drawings and sorting all keep the real name. */
const SIZE_LEAD = /^((?:extra[ -]large|extra[ -]small|small|big|large|medium|mini|jumbo|xl|xxl)\s+)+/i;
function tileName(n){ const s=String(n||"").trim(); const m=s.match(SIZE_LEAD); if(!m || m[0].length>=s.length) return s;
  return s.slice(m[0].length).trim()+" "+m[0].trim().toLowerCase(); }
/* v1.11 done-shopping dialog: one step to finish the trip and bank the bought items */
function finishSheet(){ const n=state.items.filter(i=>i.checked).length;
  return `<div class="sheet-bg" id="finishBg"><div class="sheet" id="finishSheetEl">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Done shopping?")}</div>
    <p style="margin:0 0 14px;font-size:13.5px;color:var(--muted);font-weight:600">${n===1?tf("{n} bought item in the cart. Save it to Regulars for one-tap re-adding next time?",{ n }):tf("{n} bought items in the cart. Save them to Regulars for one-tap re-adding next time?",{ n })}</p>
    <button class="optaction" id="finishRcpt">${CAMERA_SVG(16)} ${t("Read the receipt")}</button>
    <button class="optaction" id="finishSave" style="background:var(--btn);color:var(--btn-text);border-color:var(--btn)">${tf("Save {n} to Regulars &amp; finish",{ n })}</button>
    <button class="optaction" id="finishKeep">${t("Keep on list &amp; finish")}</button>
  </div></div>`; }
function dayKey(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
/* v1.97: ids are minted from the clock, and applying a week writes seven entries in the same
   millisecond. Without a counter they would all share an id, and removing one chip would remove
   every meal in the week — planRemoveEntry filters by id. */
let _peSeq = 0;
/* v1.84: an ingredient carries its category now, so it can go onto the list as the real item rather
   than as loose text. Recipes written before this version hold plain strings — normalise on read. */
/* v1.94: an ingredient is a name, a category and an AMOUNT. It was the first two, so everything the
   recipe reader worked out about how much — "2 pounds", "500 g", 3 of them — was dropped at this
   line and the shopping list got bare names. Older shapes still normalise: a plain string and a
   {name,cat} both come back with no amount, which is exactly what they meant. */
/* v2.01: meal slots. */
const MEAL_SLOTS=[["breakfast","Breakfast"],["lunch","Lunch"],["dinner","Dinner"],["snack","Snack"]];
const SLOT_LABEL={breakfast:"Breakfast",lunch:"Lunch",dinner:"Dinner",snack:"Snack"};
const SLOT_ORDER={breakfast:0,lunch:1,dinner:2,snack:3};
/* v2.05: recipe courses. recipe.course is optional — readers go through recipeCourse(). */
const COURSES=[["drinks","Drinks"],["entree","Entrée"],["main","Main"],["dessert","Dessert"]];
let planWeek = 0;        // which week the Plan tab is showing, 0 = this one
let planWeekOpen = false; // v1.97: the save/clear/apply sheet for the week on screen; v3.54: "name" while naming a plan to save
let planAdd = null;      // { day, kind:"food"|"recipe", name, ing:[{name,cat}], rid, edit, q, cat, emoji,
                         //   imp:null|"link"|"paste", impVal, impBusy, impErr }  // v1.86 recipe import
let planPick = null;     // { day, id } — the chip whose actions are open
/* v3.54: a fresh add sheet for a day — the shapes the old + menu's two buttons built. */
function newPlanAdd(day, kind){
  return kind==="food" ? {day,kind:"food",name:"",ing:[],rid:"",edit:false,q:"",cat:"",emoji:"",slot:mealSlotsOn()?"dinner":""}
    : {day,kind:"recipe",name:"",ing:[],rid:"",edit:false,step:"choose",q:"",imp:null,impVal:"",impBusy:false,impErr:"",impFail:null,src:"",pic:"",steps:[],servings:0,slot:mealSlotsOn()?"dinner":"",serves:0,course:""}; }
/* ── v3.59 the Plan redesign (the household picked all of it): Week | Recipes, a line saying where the week stands, Tonight,
   a sticky button that adds only what is new, ticks on meals already on the list, and a Recipes view. ─────────────────── */
/* v3.60: on this week, days before today fold into one line until tapped open (this visit only) */
var planPastOpen = false;
var planView = _bootTab==="week" ? "week" : "recipes";   // "week" | "recipes" — this visit only (var: render reads it at boot). v3.86 (O's ask): Recipes is on the left and opens first
/* v3.63 (O's ask): a day's + opens the Recipes view to pick for that day — a tap on a recipe plans it there — with Add recipe and
   Just a food at the top. "" when the view is browsed on its own. */
var planForDay = "";
/* v3.65's recipe library and the Recipes view's own state live in js/recipes.js since v3.68 */
/* the recipe of the meal that is open, or null for a food or a meal whose recipe is gone */
function planPickRecipe(){ if(!planPick) return null; const e=planEntries(planPick.day).find(x=>x.id===planPick.id); return (e && e.kind==="recipe" && recipeById(e.rid)) || null; }
/* v4.11: Single meal in Week's +: dinner after dinner, on the days of that week that have none */
var planSeq = false;
function dinnerAfter(day){ const on=mealSlotsOn(), t0=dayKey(new Date()); return weekKeysOf(day).find(k=>k>day && k>=t0 && (on ? dinnerFree(planEntries(k), on) : !planEntries(k).length)) || ""; }
/* v4.11: Swap: the next thing picked for that day takes the meal's place, with its people, its meal and its note */
var planSwap = null;
function swapMeal(day, id){ planPickFor(day, false, { day, id }); }
function planSwapEnd(day, sw){ sw = sw || planSwap; planSwap = null; if(!sw || sw.day!==day) return; const L = planEntries(day), old = L.find(e=>e.id===sw.id), now = L[L.length-1]; if(!old || now===old) return;
  planUpdateEntry(day, now.id, { slot:old.slot||"", serves:now.kind==="recipe" ? old.serves||now.serves||0 : 0, ...(old.note ? { note:old.note } : {}) }); planRemoveEntry(day, old.id); }
function planPickFor(day, seq, swap){ planSwap = swap||null; planSeq = !!seq; planForDay = day; planView = "recipes"; recipesReset(); render(); window.scrollTo(0,0); }
function planPickDone(){ planSeq = false; planSwap = null; planForDay = ""; planView = "week"; recipesReset(); }
function REUSE_SVG(n){ return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a8 8 0 0 1 14-4l2 2"/><path d="M20 4v5h-5"/><path d="M20 13a8 8 0 0 1-14 4l-2-2"/><path d="M4 20v-5h5"/></svg>`; }
function COPY_WK_SVG(n){ return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="12" height="12" rx="2.500"/><path d="M15.500 8.500V6A2.500 2.500 0 0 0 13 3.500H6A2.500 2.500 0 0 0 3.500 6v7A2.500 2.500 0 0 0 6 15.500h2.500"/></svg>`; }
/* v4.11 (O, from the mock-up "Market List all changes"): what is under a week's days. Planned: Save week and Clear week. Empty with a week before it: Copy last week, in one tap, and
   Fill my week. Empty with none: Fill my week. Passed: Save week if there is something to save; This week is over its days. */
function weekFootHTML(){ if(plusOn()) return "";   // all of it is in the +, under Plan the week (O: nothing under the days). What follows is for a phone whose + is a wide button over Shop's list
  const n=planWeekCount(planWeek), past=planWeek<0, reuse=plusOn() || past || !planReuseHas(planWeek) ? "" : `<div class="wkfoot wkfoot2"><button class="wkbtn" id="wkReuse">${COPY_WK_SVG(20)}<span>${t("Copy a week")}</span></button></div>`, /* with the wide + over Shop's list there is no round + to hold it */ b=(id, cls, icon, w)=>`<button class="wkbtn${cls}" id="${id}">${icon}<span>${t(w)}</span></button>`;
  if(n) return `<div class="wkfoot">${b("pwSave", "", SAVE_SVG(20), "Save week")}${past ? "" : b("pwClear", " del", ICO('<circle cx="12" cy="12" r="8.500"/><path d="M9 9l6 6M15 9l-6 6"/>',20), "Clear week")}</div>${reuse}`;
  if(past) return "";
  const c=planCopyWeek(planWeek-1, planWeek, true), f=fillFree().length ? b("wkFill", c ? "" : " go", ICO('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M8.500 14l2.500 2.500 4.500-5"/>',20), "Fill my week") : "";
  return c || f ? `<div class="wkfoot">${c ? b("wkCopy", " go", COPY_WK_SVG(20), "Copy last week") : ""}${f}</div>${c ? `<p class="wksay">${c===1 ? t("Copy brings 1 meal in one tap") : tf("Copy brings {n} meals in one tap", { n:c })}</p>` : ""}${reuse}` : reuse; }
/* v3.88 (O's pick X, "less clunky and busy"): the week is a list, one line a day, today first and larger. The line saying where the week stands, the
   Tonight box and the row of three buttons are gone: ticks and Add to list say what is on the list, today's meal is the first line, and Reuse, Save
   and Clear are in the ⋯. Fill my week and Add to list stay in reach over the bar, each only while it has something to do. (With the round + beside the bar they are in it.) */
function planStickHTML(WS){ if(plusOn()) return "";   // both are in the round + (weekWays)
  const fill = planWeekCount(planWeek) ? fillButtonHTML() : "", add = WS && WS.meals && WS.rows && WS.newN>0;
  if(!fill && !add) return "";
  return `<div class="pwstick" id="pwStick">${fill}${add ? `<button class="pwstickbtn" id="pwToList"><span class="pwsh">${t("Add to list")}</span><small class="pwss">${WS.newN===1 ? t("1 new item") : tf("{n} new items", { n:WS.newN })}</small></button>` : ""}</div>`; }
/* v3.60: the folded line for this week's past days: ▸ closed, ▾ open. v3.88: it and the days it opens are drawn under the days to come (.wklist, by
   `order`), so today is the first line; they keep their place in the page's own order, which is the week's. */
function planPastFoldHTML(pd){
  const n = pd.reduce((a,x)=>a+x.n,0), names = pd.length>1 ? `${pd[0].nm} – ${pd[pd.length-1].nm}` : pd[0].nm;
  return `<button class="pdpast" id="pdPast" aria-expanded="${planPastOpen?'true':'false'}" aria-label="${esc(planPastOpen?t("Hide past days"):t("Show past days"))}"><span>${esc(names)} · ${n===1?t("1 meal"):tf("{n} meals",{n})}</span><span aria-hidden="true">${planPastOpen?"▾":"▸"}</span></button>`; }
function foodPic(e, nm){ nm = nm || (e.rid && (recipeById(e.rid)||{}).name) || e.name; const dk = (iconStyle()==="drawn" && itemEmojiOn()) ? drawKey(nm) : null; return dk ? illSVG(dk) : (e.emoji || (e.cat ? itemEmoji(nm, e.cat) : "")); }
const PERSON_SVG = ICO('<circle cx="12" cy="8" r="3.800"/><path d="M5 20c.6-4.500 3.500-6.500 7-6.500s6.400 2 7 6.500"/>', 17);
function renderPlanTab(){ if(planPick && !planPickRecipe()){ const D=planData().days, k=Object.keys(D).find(d=>(D[d]||[]).some(x=>x.id===planPick.id)); if(k) planPick.day=k; }   // moved, or moved back by Undo: the page goes with it
  if(planPick && !planPickRecipe()){ const p=planPick; planPick=null; openMeal(p.day, p.id, true); }
  const P = planData(), s = weekStart(planWeek), todayK = dayKey(new Date());
  /* v3.59 (the Plan redesign): where the week stands, on the page — computed once per draw from the same rows the review uses */
  const WS = planView!=="recipes" ? planWeekStatus(planWeek) : null;
  const days = [], pastDays = [];
  const short = d => d.toLocaleDateString(dateLoc(),{weekday:"short"}).replace(/\.$/,""), today = t("Today");
  for(let i=0;i<7;i++){
    const d = new Date(s.getTime()+i*DAY_MS), k = dayKey(d), es0 = P.days[k]||[], isToday = k===todayK;
    /* v2.01: with slots on, a day reads breakfast → snack, unslotted last; off, it is exactly as before. */
    const slotsOn = mealSlotsOn();
    const so = e => (e.slot in SLOT_ORDER) ? SLOT_ORDER[e.slot] : 4;
    const es = slotsOn ? es0.map((e,j)=>[e,j]).sort((a,b)=>(so(a[0])-so(b[0]))||(a[1]-b[1])).map(x=>x[0]) : es0;
    const main = isToday ? es.find(e=>e.slot==="dinner") || es[es.length-1] : null;   // v3.88: today's dinner (or its last meal) is the larger one, as the Tonight box chose it
    const chips = es.map(e=>{
      const r = e.kind==="recipe" ? recipeById(e.rid) : null;
      const nm = r ? r.name : e.name;                       // a renamed recipe renames every day it is on
      /* v1.84: names picked from the app's items arrive as the dictionary holds them ("milk"), so the
         chip title-cases exactly the way every other item label in the app does. */
      /* v2.04: a meal's OWN drawing when there is one; otherwise the emoji it was saved with. No
         category-mark fallback here — a recipe name ("Pad Thai") has no category, and CAT("") is Others. */
      const em = foodPic(e, nm);
      const onList = WS && planMealSent(e, WS.sentWk);   // v3.59: its ingredients are already on the list from this week
      const slot = slotsOn && SLOT_LABEL[e.slot] ? t(SLOT_LABEL[e.slot]) : "";
      const chip = `<button class="pchip${e.kind==='recipe'?' recipe':''}${onList?' sent':''}${e===main?' main':''}" data-pchip="${esc(k)}|${esc(e.id)}">${mealPic(r, em)}<span class="pctx"><span class="pcname">${esc(cap(nm))}</span>${slot||e.note?`<span class="pcslot">${[slot, esc(e.note||"")].filter(Boolean).join(" · ")}</span>`:""}</span>${onList?`<span class="pctick" role="img" aria-label="${t("On the list")}">✓</span>`:""}</button>${r && k>=todayK ? `<button class="pcfor${e.serves && e.serves!==(r.servings||4) ? " x" : ""}" data-pfor="${esc(k)}|${esc(e.id)}" aria-label="${esc(tf("For {n}. Change {x}", { n:e.serves||r.servings||4, x:nm }))}">${PERSON_SVG}${e.serves||r.servings||4}</button>` : ""}`;
      return slideRow(chip, k+"|"+esc(e.id), ["add"], k<todayK ? [] : ["rm"], k<todayK ? "" : `data-drag="${esc(k)}|${esc(e.id)}"`);   // v4.11: slide right adds it to the list, left takes it off the day; held, it moves
    }).join("");
    /* v3.59: a day still to come that has meals but no dinner shows the gap as a "+ Dinner" chip (opens the add sheet on Dinner).
       v3.60: an empty day still to come shows it too, in place of "Nothing planned" (the household's Plan redesign). */
    const past = k < todayK, occDay = occDayHTML(k);   // v4.11: an occasion, on its day
    /* v3.88: with meal times off, an empty day shows "+ Meal", now that a day's + is its name */
    const ghost = !past && (slotsOn ? dinnerFree(es0, slotsOn) : !es0.length) ? `<button class="pghost" data-pdg="${esc(k)}"><span class="pgbox">+</span> <span>${t(slotsOn ? "Dinner" : "Meal")}</span></button>` : "";
    /* v3.60: on this week, the days before today fold into one line ("Mon – Tue · 2 meals ▸"); a tap opens them */
    if(planWeek===0 && past){ pastDays.push({ nm:short(d), n:es0.length }); if(!planPastOpen) continue; }
    days.push(`<section class="planday${isToday?' today':''}${past?' past':''}"${past?"":` data-day="${k}"`}>
      <div class="pdhead">
        <${planWeek<0 ? `span class="pdmore pdwhen"` : `button class="pdmore pdwhen" data-pd="${esc(k)}" aria-label="${tf("Add to {x}", { x:esc(d.toLocaleDateString(dateLoc(),{weekday:"long"})) })}"`}><span class="pdname">${esc(isToday ? today : short(d))}</span><span class="pddate">${esc(isToday ? short(d)+" "+d.getDate() : d.toLocaleDateString(dateLoc(),{day:"numeric",month:"short"}))}</span></${planWeek<0 ? "span" : "button"}>
        ${(chips||ghost||occDay) ? `<div class="pdchips">${occDay}${chips}${ghost}</div>` : `<span class="pdempty">${t("Nothing planned")}</span>`}
      </div>
    </section>`);
  }
  if(pastDays.length) days.unshift(planPastFoldHTML(pastDays));
  app.innerHTML = `
    <div class="topfix" id="topfix">
      ${topRowHTML(0)}
    </div>
    <div class="wrap" role="main">
    <div class="zoomwrap"><div class="zoomer" id="zoomer">
      ${pageBlocksHTML("plan", { "plan.week": `${planView==="recipes" ? homeCardHTML()+recipesHTML() : `<div class="planweek plain">
        <button class="pwarrow" id="pwPrev" aria-label="${t("Previous week")}">‹</button>
        <button class="pwlbl" id="pwNow">${esc(weekLabel(planWeek))}</button>
        <button class="pwarrow" id="pwNext" aria-label="${t("Next week")}">›</button>
      </div>`}`,
      /* v4.06 (O: "That plan Monday looks off"; mock-up A, just the days). v4.11: an empty week with no week before it says what to do; one that has passed has the way back */
      "plan.hint": planView==="recipes" ? "" : planWeek<0 ? `<button class="wkbtn wknow" id="wkNow">${CAL_NAV_SVG}<span>${t("This week")}</span></button>` : Object.values(P.days).some(d=>d && d.length) ? "" /* v4.06: once a first meal is planned an empty week is just its days */ : `<div class="wklead" role="note"><b>${t("What’s for dinner this week?")}</b><span>${t(plusOn() ? "Tap a day to choose, or press + and Plan the week." : "Tap a day to choose, or let the app suggest.")}</span></div>`,
      "plan.days": planView!=="recipes" ? `<div class="wklist">${days.join("")}</div>${weekFootHTML()}` : "",
      "plan.tolist": (planView!=="recipes" && planStickHTML(WS)) ? `<div class="pwstickpad" aria-hidden="true"></div>` : "" })}
    </div></div>
  </div>
  ${planView!=="recipes" ? `<div class="barfade" aria-hidden="true"></div>`+planStickHTML(WS) : ""}${bottomNav({planId:"planNavP",planActive:true,cartId:"cartNavP",cartActive:false,plus:plusOn()?"planAddFab":"",plusName:planView==="recipes" ? t("Add recipe") : t("Plan the week")+(weekNew(WS) ? ", "+(WS.newN===1 ? t("1 new item") : tf("{n} new items", { n:WS.newN })) : ""),plusN:planView==="recipes" ? 0 : weekNew(WS)})}${userTilesHTML()}
  ${planWeekOpen?planWeekSheet():""}
  ${(planView==="recipes"||planPick)?recipePageHTML():""}${planAdd?(readPageHTML()||planAddSheet()):""}${daySheetHTML()}${twiceHTML()}
  ${changeNow()==="occ" ? "" : changeHTML()}${fillIsOpen()?fillSheet():""}
  ${linkAsk?linkAskHTML():""}${smartOpen?smartSheet():""}${rcpt?rcptSheet():""}${MISS?MISS.html():""}${tenSheet?tenSheetHTML():""}${cmpOpen?cmpSheetHTML():""}${occHTML()}${givenHTML()}${changeOver()}${listAskHTML()}${shareHTML1()}${shopsHTML()}${spendOpen?spendSheetHTML():""}${amOpen?amSheetHTML():""}${shopPick?shopPickHTML():""}${priceDiagOpen?priceDiagHTML():""}${cardEdit?cardEditHTML():""}${cardShow?cardShowHTML():""}${stuckOpen?stuckHTML():""}${locDiagOpen?locDiagHTML():""}${rpt?rptSheet():""}${rst?rstSheet():""}${siriOpen?siriSheetHTML():""}${shareInOpen?shareInSheetHTML():""}${dictOpen?dictSheetHTML():""}${noListOpen?noListSheetHTML():""}
  ${listsOpen?listsSheet():""}${shareHTML()}${joinHTML()}
  ${listActOpen?listActSheet():""}
  ${newListOpen?newListSheet():""}
  ${toast?`<div class="toast" id="toast"><span>${esc(t(toast))}</span>${toastAction?`<button id="undoBtn" class="undobtn">${esc(t(toastAction.label))}</button>${toastAction.more?`<button id="undoMore" class="undobtn">${esc(t(toastAction.more.label))}</button>`:""}`:""}</div>`:""}`;
}
/* v2.09: receipt reading. rcpt is null when closed; otherwise
   { busy, err, store:{id,name}, detected, date, total, lines:[{raw,name,qty,weight,price,cat,keep,match}] }. */
let rcpt = null;
/* v2.13: a note to the person who builds the app, from inside it. v3.74 (the household: "Send feedback … make it very clear and
   simple"): one box, no kinds to pick and no tick box — the app details always go with it, and a line says which.
   It goes to /api/feedback, which keeps it in a private file for the builder (v4.11, js/inbox.js; until then a GitHub issue or the
   server's log). Never the list itself. Every wait is visible and ends: a spinner while sending, a 20s limit, and on failure a message
   plus a way to share the text instead. */
let rpt = null;   // { text, busy, err, sent, about: what the first line already says }
/* v4.11 (O: Feedback in a recipe's three dots): the same sheet, with the recipe's name already written, where the person sees it and can take it out */
function feedback(about){ rpt={ text:about+"\n", about }; render(); rptEnd(); }
function rptEnd(){ const ta=app.querySelector("#rptText"); if(ta){ ta.focus({ preventScroll:true }); ta.setSelectionRange(ta.value.length, ta.value.length); } }
let rst = null;   // v2.15 the restore confirmation sheet: { list, label }
const RPT_DAY_CAP = 10;
function rptToday(){ const d=dayKey(new Date()); try{ const v=String(localStorage.getItem("ml_rptday")||"").split("|"); return v[0]===d ? (+v[1]||0) : 0; }catch(e){ return 0; } }
function rptCount(){ const d=dayKey(new Date()); try{ localStorage.setItem("ml_rptday", d+"|"+(rptToday()+1)); }catch(e){} }
/* v4.14 (O: "should we show general as default but user can pick more detail if they want to ?"): what it is about. A recipe's own Feedback has its name in the words already */
const RPT_PAGES = [["general","General"],["recipes","Recipes"],["week","Week"],["shop","Shop"],["settings","Settings"]];
function rptDiag(){ let th=""; try{ th=document.documentElement.getAttribute("data-theme")||(document.body.classList.contains("dark")?"dark":"light"); }catch(e){}
  return { version:APP_VERSION, page:rpt && rpt.about ? "recipe" : (rpt && rpt.page) || "general", layout:dispBase()+" "+largeCols()+" cols",
    icons:itemEmojiOn()?iconStyle():"off", theme:th, screen:innerWidth+"x"+innerHeight, ua:String(navigator.userAgent||"").slice(0,120) }; }
function rptSheet(){
  const head=`<div class="disp" style="font-weight:800;font-size:17px;margin-bottom:4px">${REPORT_SVG(18)} ${t("Send feedback")}</div>`;
  const wrap=b=>`<div class="sheet-bg kbpin" id="rptBg"><div class="sheet" id="rptSheet">${head}${b}</div></div>`;
  if(rpt.busy) return wrap(`<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${t("Sending…")}</div>`);
  if(rpt.sent) return wrap(`<div role="status" style="padding:6px 2px 16px;color:var(--text);font-weight:600;line-height:1.5">${t("Thanks — it's been sent.")}</div><button class="optaction" id="rptOk">${t("OK")}</button>`);
  return wrap(`${rpt.about ? "" : `<p class="palabel" id="rptAbout">${t("About")}</p><div class="rptpages" role="group" aria-labelledby="rptAbout">${RPT_PAGES.map(([k, l])=>{ const on=(rpt.page||"general")===k; return `<button class="catchip${on?" on":""}" data-rptpage="${k}" aria-pressed="${on}">${t(l)}</button>`; }).join("")}</div>`}<textarea id="rptText" class="rpttext" maxlength="2000" rows="6" aria-label="${t("Your feedback")}" aria-describedby="rptInfo" placeholder="${t("What went wrong, what did you expect, or what would you change?")}">${esc(rpt.text||"")}</textarea>
    <div class="rcnote" id="rptInfo">${t("Goes to the person who builds the app, with what it is about, the app's version, its look, the screen size and the browser. Never your list.")}</div>
    ${rpt.err?`<div class="rpterr" role="alert">${esc(t(rpt.err))}${rpt.canShare?` <button class="linkbtn" id="rptShare">${t("Share it instead")}</button>`:""}</div>`:""}
    <div class="ppedbtns"><button class="optaction" id="rptCancel">${t("Cancel")}</button><button class="newlist" id="rptSend">${t("Send")}</button></div>`); }
function rptSend(){ const text=String(rpt.text||"").trim();
  if(!text || text===rpt.about){ rpt.err="Write a few words first."; rpt.canShare=false; render(); if(rpt.about) rptEnd(); return; }
  if(rptToday()>=RPT_DAY_CAP){ rpt.err=tf("That's {n} messages today from this phone. Try again tomorrow.", { n:RPT_DAY_CAP }); rpt.canShare=true; render(); return; }
  const body={ kind:"feedback", text, diag:rptDiag() };
  rpt.busy=true; rpt.err=""; render();
  const ctl=(typeof AbortController!=="undefined") ? new AbortController() : null;
  const timer=setTimeout(()=>{ if(ctl) ctl.abort(); }, 20000);
  apiFetch("/api/feedback", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
    .then(r=>r.json().catch(()=>({})).then(j=>({ ok:r.ok, j })))
    .then(({ok,j})=>{ if(!rpt) return; if(!ok || !j || j.ok!==true) throw Object.assign(new Error("not sent"), { full:!!(j && (j.code==="full" || j.code==="quota")) });
      rptCount(); rpt={ sent:true }; render(); })
    .catch(e=>{ if(!rpt) return; rpt.busy=false; rpt.canShare=true;
      rpt.err = (e && e.full) ? "Too many messages came in today, so this one wasn't sent. Try again tomorrow, or share it instead." : (e && e.name==="AbortError") ? "That took too long. Check the connection and try again." : "Couldn't send it. Try again, or share it instead.";
      render(); })
    .finally(()=>clearTimeout(timer)); }
async function rptShare(){ const msg=`Market List ${APP_VERSION} — ${t("Feedback")}\n\n${String(rpt.text||"").trim()}`;
  try{ if(hasShare()){ await share({ text:msg }); return; } }catch(e){ if(e && e.name==="AbortError") return; }
  try{ await copyText(msg); showToast("Copied — paste it into a message"); }catch(e){ showToast("Couldn't share on this device"); } }
function wireRptSheet(){ if(!rpt) return;
  const close=()=>{ rpt=null; render(); };
  const bg=app.querySelector("#rptBg"); if(bg) bg.onclick=e=>{ if(e.target===bg && !rpt.busy) close(); };
  ["#rptOk","#rptCancel"].forEach(id=>{ const b=app.querySelector(id); if(b) b.onclick=close; });
  const ta=app.querySelector("#rptText"); if(ta) ta.oninput=()=>{ rpt.text=ta.value; };   // no re-render while typing
  app.querySelectorAll("[data-rptpage]").forEach(b=>b.onclick=()=>{ rpt.page=b.dataset.rptpage; render(); const n=app.querySelector(`[data-rptpage="${rpt.page}"]`); if(n) n.focus({ preventScroll:true }); });
  const sd=app.querySelector("#rptSend"); if(sd) sd.onclick=rptSend;
  const sh=app.querySelector("#rptShare"); if(sh) sh.onclick=rptShare; }
/* free, with a soft daily cap per device — the model call is the one real cost. A count, not a look,
   so ml_rcptday is in BOTH exclusion lists. */
const RCPT_DAY_CAP = 30;   // v2.29: was 10 — a household reading the week's receipts in one go hit it, and the prompt vanished without a word
function rcptToday(){ const d=dayKey(new Date()); try{ const v=String(localStorage.getItem("ml_rcptday")||"").split("|"); return v[0]===d ? (+v[1]||0) : 0; }catch(e){ return 0; } }
function rcptCount(){ const d=dayKey(new Date()); try{ localStorage.setItem("ml_rcptday", d+"|"+(rcptToday()+1)); }catch(e){} }
/* v2.11: the picker is ATTACHED to the page before it opens. iOS Safari does not reliably fire "change" on a
   file input that is not in the document, so the photo was chosen and then nothing happened at all — no
   sheet, no error (the household: "no indication that something is happening or failed"). */
function rcPick(){ photoFrom("Read a receipt", rcRead); }   /* js/platform.js builds the attached input */
/* v2.09: the saved real stores, in one place — rcStoreFor, the sheet's chips and their wiring all agree. */
function rcSavedStores(){ return shopsSaved(); }   // v4.11: each chain once; not the shops that only came from receipts
function rcStoreFor(detected){ const hit=receiptShop(detected); if(hit) return hit;
  const act=activeStore(); if(!String(detected||"").trim() && act && isRealStore(act.id)) return { id:act.id, name:storeName(act) };
  return { id:"", name:String(detected||"").trim() }; }
function rcRead(file){
  if(rcptToday()>=RCPT_DAY_CAP){ rcpt={ err:tf("That's {n} receipts read on this phone today, the most in a day. Keep the receipt — it can be read tomorrow.", { n:RCPT_DAY_CAP }) }; render(); return; }
  /* v2.11: every wait is visible, and every wait ends — either in the review or in a message. The sheet
     opens the moment a photo is chosen and says which step it is on; the request is abandoned after 75s
     (the function itself stops at 60s), so a dead connection can never leave the sheet spinning. */
  rcpt={ busy:true, step:"Preparing the photo…" }; render();
  const ctl=(typeof AbortController!=="undefined") ? new AbortController() : null;
  const timer=setTimeout(()=>{ if(ctl) ctl.abort(); }, 75000);
  planShrinkImage(file, 2000, 0.8)
    .then(img=>{ if(rcpt && rcpt.busy){ rcpt.step="Reading the receipt…"; render(); }
      return apiFetch("/api/receipt", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ image:img }), signal: ctl ? ctl.signal : undefined }); })
    .then(r=>r.json().catch(()=>({})).then(j=>({ ok:r.ok, j, st:r.status })))
    .then(({ok,j,st})=>{ if(!rcpt) return;
      if(!ok){ const c=j && j.code, why=c || ("HTTP " + st);
        uiTrail("receipt failed: " + why);   // v2.92: so Send feedback carries it
        rcpt={ why, err: c==="signin" ? "This phone isn't signed in yet. Check your connection and try again."
          : c==="appcheck" ? "The app couldn't prove it's the real app. Close it completely and open it again."
          : c==="not_configured" ? "Receipt reading isn't set up on the server yet."
          : c==="quota" ? "The free reading allowance is used up for today. Try again tomorrow."
          : c==="busy" ? "The reader is busy. Try again in a minute."
          : (c==="bad_image" || c==="too_large") ? "Couldn't use that photo. Try a closer, flatter one."
          : c==="vision_model" ? "Photo reading isn't set up on this account."
          : c==="model" ? "The receipt reader's model has changed on the server — it needs a new setting."
          : c==="unreadable" ? "The reader couldn't make sense of that photo. Try again, flat and in good light."
          : "The reader had a problem. Try again in a minute." }; render(); return; }
      rcptCount();
      const allowed=catList().map(c=>c.id), used=new Set();
      const lines=(Array.isArray(j.items)?j.items:[]).map(x=>{ const known=knownEntry(x.name);
        const cat=newCat(allowed.includes(x.category) ? x.category : ((known && known.cat) || "others"), x.name);
        const m=rcMatchItem(x.name, used); if(m) used.add(m.id);
        return { raw:String(x.raw||""), name:String(x.name||""), qty:+x.qty||1, weight:String(x.weight||""), note:String(x.note||"").slice(0,60), unit:+x.unit_price||0, per:String(x.per||""), price:+x.price||0, cat, keep:true, match:m?m.id:null }; });
      if(!lines.length){ rcpt={ err:"Couldn't find any items on that. Is it a receipt?" }; render(); return; }
      rcpt={ store:rcStoreFor(j.store), detected:String(j.store||""), date:(/^\d{4}-\d{2}-\d{2}$/.test(j.date||"") ? j.date : dayKey(new Date())), total:+j.total||0, lines, discounts:Array.isArray(j.discounts)?j.discounts:[], place:String(j.place||"").slice(0,40) };
      rcPair();   // v2.31: pair the lines with the cart, in tick order
      render(); })
    .catch(e=>{ if(rcpt){ const why = navigator.onLine===false ? "network" : (e && e.name==="AbortError") ? "timeout" : (e && e.name==="TypeError") ? "network" : ((e && e.name) || "error");
      uiTrail("receipt failed: " + why);
      rcpt={ why, err: navigator.onLine===false ? "No connection. Try again when you're online."
        : (e && e.name==="AbortError") ? "That took too long. Try again, or with a closer photo."
        : "Couldn't read that receipt." }; render(); } })
    .finally(()=>clearTimeout(timer)); }
/* v4.10 one photo, from Shop or Recipes, and the app works out what it is (js/missing.js, fetched when Photo is pressed): a fridge or freezer shows what is
   probably missing, a recipe, a list and a receipt go to their readers. It took the place of "What's in the fridge?" in Settings (v2.94).
   MISS: the module once fetched. var: render() reads it at boot. A photo is never lost to a page that can't be fetched: `plain` reads it as before. */
var MISS = null, missLoading = null;
const MISSING_APP = { t, tf, esc, get app(){ return app; }, get state(){ return state; }, get same(){ return same; }, get sameAns(){ return sameAns; }, get dateLoc(){ return dateLoc; }, get camera(){ return CAMERA_SVG(22); },
  render:()=>render(), save:()=>save(), apiFetch:(u, o)=>apiFetch(u, o), uiTrail:x=>uiTrail(x), dayKey:d=>dayKey(d), every:d=>lowEvery(d), photoFrom:(a, b, c)=>photoFrom(a, b, c), bought:missBought,
  add:e=>{ const r=putItem(e, { anyNote:true }); if(r && r.added) playPlan(true); return r; }, drop:id=>{ playPlan(false); state.items=state.items.filter(i=>i.id!==id); save(); }, takeOff:missTakeOff, tiles:missTiles };
function missGet(){ if(MISS) return Promise.resolve(MISS); if(!missLoading) missLoading=import("./missing.js?v=4.14").then(m=>{ m.boot(MISSING_APP); MISS=m; return m; }).catch(e=>{ missLoading=null; throw e; }); return missLoading; }
/* v4.11 Settings › Help › Feedback received, only for the account that looks after the app: js/inbox.js, fetched when the page is opened */
var INBOX = null, inboxErr = false;
const INBOX_APP = { t, esc, get app(){ return app; }, get dateLoc(){ return dateLoc; }, render:()=>{ if(optOpen && optPg==="Feedback received") render(); }, apiFetch:(u, o)=>apiFetch(u, o), showToast:x=>showToast(x),
  get state(){ return state; }, get listCode(){ return listCode; }, STORES, APP_VERSION, get aiItems(){ return aiItems; }, get aiItemsApplied(){ return aiItemsApplied; }, get aiOrder(){ return aiOrder; }, get purch(){ return purch; }, get predictCfg(){ return predictCfg; }, get storeSel(){ return storeSel; }, get useLoc(){ return useLoc; },
  get sortModeFor(){ return sortModeFor; }, get catList(){ return catList; }, get storeById(){ return storeById; }, get storeOverride(){ return storeOverride; }, get storeCoord(){ return storeCoord; }, get storeLocs(){ return storeLocs; }, get builtMap(){ return builtMap; }, get histRead(){ return histRead; } };
/* v4.13: one tap sends what the three diagnostics hold, for the account that looks after the app (js/inbox.js) */
var _diagSend = null;   // { busy } or { ok } or { err }. var: render reads it at boot
function diagSendHTML(){ const d=_diagSend; if(!inboxMine()) return "";
  return `<button class="optaction" id="optDiagSend"${d&&d.busy?" disabled":""}>${d&&d.busy ? `<span class="spin" aria-hidden="true"></span> ${t("Sending…")}` : tf("Send the diagnostics of {x}", { x:esc(state.name || t("this list")) })}</button>
    <div class="opthint" id="optDiagSaid" role="status">${d&&d.ok ? t("Sent. Claude can read it now.") : d&&d.err ? esc(d.err) : t("The order it learned, what you buy and when, prices, and your shops with their aisles and saved places. No names, no cards, and not your home.")}</div>`; }
async function diagSendGo(){ if(_diagSend && _diagSend.busy) return;
  if(partOn("prices") && !_partsSeen.prices){ _diagSend={ err:t("Your prices are still loading. Try again in a moment.") }; render(); return; }
  _diagSend={ busy:true }; render();
  try{ if(!INBOX){ const m=await import("./inbox.js?v=4.14"); if(!INBOX){ m.boot(INBOX_APP); INBOX=m; } } await INBOX.sendDiag(); _diagSend={ ok:true }; }
  catch(e){ console.warn("[diag] not sent", (e && (e.code || e.name)) || "error"); _diagSend={ err:e && e.code==="owner" ? t("Only the person who looks after the app can send this.") : t("Couldn't send it. Check the signal and try again.") }; }
  if(optOpen) render(); }
const inboxMine = () => { try{ return localStorage.getItem("ml_soc_own")==="1"; }catch(e){ return false; } };
function inboxHTML(){ return INBOX ? INBOX.html() : inboxErr ? `<div class="inbox"><p role="alert">${t("Couldn't load this page. Check the signal and try again.")}</p><button class="storechip" id="inbFetch">${t("Try again")}</button></div>` : `<div class="inbox"><p role="status"><span class="spin" aria-hidden="true"></span> ${t("Loading…")}</p></div>`; }
function wireInbox(){ const ds=app.querySelector("#optDiagSend"); if(ds) ds.onclick=diagSendGo;
  if(optPg!=="Feedback received"){ if(INBOX) INBOX.leave(); return; } if(INBOX){ INBOX.wire(); return; }
  const b=app.querySelector("#inbFetch"); if(b) b.onclick=()=>{ inboxErr=false; render(); }; if(!inboxErr) import("./inbox.js?v=4.14").then(m=>{ if(!INBOX){ m.boot(INBOX_APP); INBOX=m; } INBOX_APP.render(); }).catch(()=>{ inboxErr=true; INBOX_APP.render(); }); }
function photoSort(files, o, plain){ missGet().then(m=>m.start(files, o)).catch(()=>plain()); }
/* past shops, for the photo: what is due, and what is bought again and again but isn't due. What was hidden as a wrong guess this week is in neither */
function missBought(){ const due=predictDue(true, true), now=Date.now(), dz=(predictSeen[predictPeriod()]||{}).dismissed||[], other=[];
  for(const key in purch){ const rec=purch[key], cad=cadenceOf(rec); if(!cad || dz.includes(key) || due.some(d=>d.key===key)) continue;
    if(now-rec.ts[rec.ts.length-1] <= Math.max(cad*3, cad+28*DAY_MS)) other.push(rec); }
  return { due, other:other.sort((a,b)=>b.ts.length-a.ts.length) }; }
/* on the list, and there at home after all: off the list, which is a removal and never a purchase (CLAUDE.md "A tick is not a purchase") */
function missTakeOff(ids){ const S=new Set(ids), prev=snapState(); let n=0; state.items.forEach(i=>{ if(S.has(i.id) && !i.checked){ histLog("rm", i.name); n++; } });
  state.items=state.items.filter(i=>!(S.has(i.id) && !i.checked)); if(!n) return; save(); showUndo(prev, n===1 ? "Took 1 item off the list" : tf("Took {n} items off the list", { n })); }
/* the page's tiles are Shop's own, always three across, as on the mock-up O chose: the other layouts leave out why a thing is there. The layout and the width a
   tile is fitted to are Shop's again before anything else is drawn */
function missTiles(L){ const m=optMode(), was=displays[m], w=_tileW; displays[m]="grid3"; _tileW=(Math.min(window.innerWidth||390, 480)-48)/3;
  try{ return `<div class="shop"><div class="zoomer ${styl()} gridmode grid3"><div class="pills">${L.map(({ r, on, note })=>{
    const cat=CAT(catShown(on ? on.cat : newCat(r.cat||"others", r.name))), full=itemFill()==="full";
    return tileHTML({ cls:on ? "reg-in" : "reg-out", attrs:`data-msadd="${esc(r.key)}" aria-pressed="${!!on}"`, color:cat.color, full, style: full ? fullStyle(cat.color, !!on) : itemFill()==="soft" ? (on ? fullStyle(cat.color, true) : softStyle(cat.color)) : itemFill()==="empty" ? "" : `border-left:4px solid ${catEdge(cat.color, !!on)}`,
      icon:tileIcon(itemIcon(r.name, cat.id), metaCol(cat.color, !!on, full && !!on), ""), name:cap(tileName(r.name)), note:on ? t("On the list") : note, amt:amtText(on ? on.qty : r.qty, on ? on.weight : r.weight), marks:on ? [{ k:"low", h:`<span class="pmark">${LOW_TICK}</span>` }] : [] }); }).join("")}</div></div></div>`; }
  finally{ displays[m]=was; _tileW=w; } }
/* v2.20 the 10% shop (plan item 3). The logic is js/tenpct.js; this is the app's side: the household's memberships and
   "used" marks live in the list (state.memb, shared by every phone), the Shop card, the stock-up sheet, the receipt hook. */
var tenSheet = null;   // { chain, rows, pct, cap, base } while the stock-up sheet is open. var: render() reads it at boot
function memb(){ return membNorm(state.memb); }
function membSave(m){ state.memb = m; save(); render(); }
function membUsed(chain, d){ const c = memb()[chain], p = periodOf(d || new Date(), c.day); return c.used[p.key] ? p : null; }
function membMark(m, chain, on, d){ const c = m[chain], p = periodOf(d || new Date(), c.day);
  if(on) c.used[p.key] = Date.now(); else delete c.used[p.key];
  const ks = Object.keys(c.used).sort(); while(ks.length > 13) delete c.used[ks.shift()];   // a year of marks is plenty
  return p; }
/* the unit price from the price memory, preferring a record from that chain's stores */
function chainPriceOf(chain){ return name => { const a = priceLookup(name); if(!a || !a.length) return null;
  let r = null; for(let i = a.length - 1; i >= 0; i--){ if(chainOfStore(a[i].sn) === chain){ r = a[i]; break; } }
  if(!r) r = a[a.length - 1];
  const unit = (+r.p || 0) / Math.max(1, +r.q || 1); return unit > 0 ? { unit, sn:r.sn || "" } : null; }; }
function tenModel(chain){ const c = memb()[chain]; return Object.assign({ chain, pct:c.pct, cap:c.cap }, stockUp({ purch:state.purch || {}, priceOf:chainPriceOf(chain), pct:c.pct, cap:c.cap })); }
/* v3.96: the stock-up list of each membership that is on, under the cards (it was in the ⋯) */
function tenRows(){ return Object.keys(CHAINS).filter(k=>memb()[k] && memb()[k].on).map(k=>`<button class="optaction" id="smTen-${k}" data-sm-ten="${k}">${tf("{x} stock-up list for {m}", { x:esc(CHAINS[k].short), m:esc(monthName(periodOf(new Date(), memb()[k].day))) })}</button>`).join(""); }
function tenOpen(chain){ const s = tenModel(chain); tenSheet = { chain, rows:s.rows, pct:s.pct, cap:s.cap, base:s.base }; render(); }
/* v2.92 "Later" (was "Not this month"): ml_tenhide holds chain|periodKey|untilMs — the card comes back at untilMs. The old
   form chain|periodKey still puts it away for that whole period. */
function tenSnooze(chain, key){ let v = ""; try{ v = localStorage.getItem("ml_tenhide") || ""; }catch(e){ return null; }
  const a = v.split("|"); if(a[0] !== chain || a[1] !== key) return null;
  if(a.length < 3) return { until:Infinity };
  const u = +a[2]; return { until: isFinite(u) ? u : Infinity }; }
function tenLater(chain, p){ const now = Date.now(), H12 = 12 * 3600000;
  const cand = [+p.start + 14 * 86400000, +p.end - 7 * 86400000, +p.end - 2 * 86400000];
  let until = cand.find(x => x - now > H12); if(until === undefined) until = +p.end;
  try{ localStorage.setItem("ml_tenhide", chain + "|" + p.key + "|" + until); }catch(e){}
  render();
  showToast(until === +p.end ? tf("Put away until {m} ends", { m:monthName(p) }) : tf("We'll remind you on {d}", { d:new Date(until).toLocaleDateString(dateLoc(), { day:"numeric", month:"short" }) })); }
function monthName(p){ return p.start.toLocaleDateString(dateLoc(), { month:"long" }); }
/* The Shop card: a membership that is on, unused this period, not put away for it — in the last seven days of the
   period, or whenever you are at one of that chain's stores, or (v2.92) when a "Later" reminder has come due. */
function tenCardHTML(){ const m = memb(), st = activeStore(), here = st ? chainOfStore(st.name) : "";
  for(const k of Object.keys(CHAINS)){ const c = m[k]; if(!c.on) continue;
    const p = periodOf(new Date(), c.day), z = tenSnooze(k, p.key), due = !!(z && Date.now() >= z.until);
    if(c.used[p.key] || (z && !due) || !(p.daysLeft <= 7 || here === k || due)) continue;
    const s = tenModel(k), sh = CHAINS[k].short;
    const head = here === k && p.daysLeft > 7 ? tf("You're at {x}: your {p}% is unused", { x:esc(sh), p:c.pct }) : (p.daysLeft === 1 ? tf("Your {x} {p}% is unused — {n} day left", { x:esc(sh), p:c.pct, n:p.daysLeft }) : tf("Your {x} {p}% is unused — {n} days left", { x:esc(sh), p:c.pct, n:p.daysLeft }));
    const body = s.total > 0 ? tf("Stock up on about {a} of things you rebuy and save about {b}.", { a:priceMoney(s.total), b:priceMoney(s.saving) }) : tf("Use it on a big shop before it runs out: up to {a} off.", { a:priceMoney(c.cap) });
    return `<div class="installcard tencard" id="tenCard" role="note" data-chain="${k}" data-period="${p.key}">
      <div class="ic-t">${esc(head)}</div><div class="ic-b">${body}</div>
      <div class="ic-btns">${s.rows.length ? `<button class="newlist" id="tenCardList">${t("See the list")}</button>` : ""}<button class="optaction" id="tenCardUsed">${t("Used it")}</button><button class="optaction" id="tenCardHide" aria-label="${t("Remind me later this month")}">${t("Later")}</button></div>
    </div>`; }
  return ""; }
function tenSheetHTML(){ const tn = tenSheet; if(!tn) return ""; const c = memb()[tn.chain], p = periodOf(new Date(), c.day), sum = stockTotal(tn.rows, tn.pct, tn.cap), n = tn.rows.filter(r => r.sel).length;
  const row = (r, i) => `<label class="tenrow${r.sel ? "" : " off"}"><input type="checkbox" data-ten-row="${i}" ${r.sel ? "checked" : ""} ${r.priced ? "" : "disabled"}>
    <span class="tr-n">${esc(cap(r.name))}<span class="tr-s">${r.every === 1 ? tf("usually {q} every {n} day", { q:r.usual, n:r.every }) : tf("usually {q} every {n} days", { q:r.usual, n:r.every })}${r.weight ? " · " + esc(r.weight) : ""}${r.ask ? " · " + t("keeps if frozen") : ""}</span></span>
    <div class="qstep2 tenqty"><button data-ten-qm="${i}|-1" aria-label="${t("Less")}">−</button><span>${r.qty}</span><button data-ten-qm="${i}|1" aria-label="${t("More")}">+</button></div>
    <span class="tr-p">${r.priced ? priceMoney(r.total) : t("no price yet")}</span></label>`;
  return `<div class="sheet-bg" id="tenBg"><div class="sheet" id="tenSheet" role="dialog" aria-labelledby="tenTitle">
    <div class="disp" id="tenTitle" style="font-weight:800;font-size:17px;margin-bottom:4px">${tf("{chain} {pct}% shop", { chain:esc(CHAINS[tn.chain].short), pct:tn.pct })} · ${esc(monthName(p))}</div>
    <div class="hint" style="text-align:left;margin:0 0 10px">${tf("Things that keep, enough for a month — fresh food is left out, buy it as usual. Change an amount with − and +. Priced from your receipts, ticked until the shop earns the whole discount ({x}).", { x:priceMoney(tn.base) })}</div>
    ${tn.rows.length ? `<div class="tenrows">${tn.rows.map(row).join("")}</div>` : `<div class="hint" style="text-align:left">${t("Nothing to suggest yet: this needs things you have bought at least twice, and their prices from a receipt.")}</div>`}
    <div class="tensum" role="status">${tf("{n} ticked", { n })} · ${priceMoney(sum.total)} · ${tf("saves {x}", { x:priceMoney(sum.saving) })}${sum.saving >= tn.cap ? " " + t("(the most it gives)") : ""}</div>
    <div class="ppedbtns" style="margin-top:10px"><button class="newlist" id="tenAdd" ${n ? "" : "disabled"}>${tf("Add {n} to the list", { n })}</button><button class="optaction" id="tenClose" style="margin-top:0">${t("Close")}</button></div>
  </div></div>`; }
function tenAddToList(){ const tn = tenSheet; if(!tn) return; let n = 0; const prev = snapState();   // v3.17: undoable
  for(const r of tn.rows){ if(!r.sel) continue; n++;
    putItem({ name:r.name, qty:r.qty, cat:r.cat, weight:r.weight }, { qty:"max", anyNote:true, quiet:true }); }   // v3.00: the add flow
  tenSheet = null; save(); render(); showUndo(prev, tf("Added {n} for the {chain} {pct}% shop", { n, chain:CHAINS[tn.chain].short, pct:tn.pct })); }
function wireTenSheet(){
  app.querySelectorAll("[data-ten-row]").forEach(b => b.onchange = () => { const r = tenSheet && tenSheet.rows[+b.dataset.tenRow]; if(r){ r.sel = b.checked; renderTen(); } });   // v3.15 (H4): only the sheet
  const ta = app.querySelector("#tenAdd"); if(ta) ta.onclick = tenAddToList;
  const tc = app.querySelector("#tenClose"); if(tc) tc.onclick = () => { tenSheet = null; render(); };
  const tb = app.querySelector("#tenBg"); if(tb) tb.onclick = e => { if(e.target === tb){ tenSheet = null; render(); } };
  const cl = app.querySelector("#tenCardList"); if(cl) cl.onclick = () => tenOpen(app.querySelector("#tenCard").dataset.chain);
  const cu = app.querySelector("#tenCardUsed"); if(cu) cu.onclick = () => { const m = memb(), k = app.querySelector("#tenCard").dataset.chain; const p = membMark(m, k, true); membSave(m); showToast(tf("{chain} {pct}% marked as used for {m}", { chain:CHAINS[k].short, pct:m[k].pct, m:monthName(p) })); };
  const ch = app.querySelector("#tenCardHide"); if(ch) ch.onclick = () => { const c = app.querySelector("#tenCard"), k = c.dataset.chain; tenLater(k, periodOf(new Date(), memb()[k].day)); };
  /* v2.92: a row's amount — the stepper sits in the row's <label>, so its taps must not toggle the checkbox */
  app.querySelectorAll("[data-ten-qm]").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation();
    const [i, d] = b.dataset.tenQm.split("|"), r = tenSheet && tenSheet.rows[+i]; if(!r) return;
    const sc = app.querySelector(".tenrows"), top = sc ? sc.scrollTop : 0;
    setRowQty(r, r.qty + (+d)); renderTen();   // v3.15 (H4)
    const sc2 = app.querySelector(".tenrows"); if(sc2) sc2.scrollTop = top; });
}
/* v2.21 which store is cheaper for this list (plan item 6) — the logic is js/compare.js. The list is what is still to buy;
   prices are the household's own, from receipts, at most 60 days old. A store's chain with an unused 10% this month
   says what that would take off. */
var cmpOpen = false;   // the comparison sheet. var: render() reads it at boot
/* v2.47 shared shelf prices (opt-in, plan item 5) — the logic is js/shared.js. Households who turn it on pool their unit
   prices at the national chains; "Which store is cheaper" fills its gaps with the median of at least two households. */
/* v3.19 shelf prices (docs/price-feed.md): a preference, default off — ml_feed is in APP_EXCLUDE_BOOT and APP_EXCLUDE */
/* v3.77: the price service behind it was never set up (docs/price-feed.md; no key on the server), so its switch is greyed and it is off on every phone, one that had
   switched it on included: that choice is taken back, so nothing starts by itself the day FEED_SET_UP becomes true. A suite says it is set up with window.__feedReady. */
const FEED_SET_UP = false;
function feedReady(){ try{ if(navigator.webdriver && window.__feedReady) return true; }catch(e){} return FEED_SET_UP; }
function feedOn(){ if(!feedReady()) return false; try{ return localStorage.getItem("ml_feed")==="1"; }catch(e){ return false; } }
try{ if(!feedReady()) localStorage.removeItem("ml_feed"); }catch(e){}
function sharePxOn(){ try{ return localStorage.getItem("ml_sharepx")==="1"; }catch(e){ return false; } }
function shareEmailAcct(){ const u=_auth && _auth.currentUser; return !!(u && !u.isAnonymous); }
var sharedCache = {};   // key → { med, t }. var: cmpModel can run at boot
var _sharedPending = 0, _sharedRenderT = null;
function sharedFetch(keys){ if(!db) return; const now=Date.now(); let started=0;
  for(const k of keys){ if(started>=60) break; const c=sharedCache[k]; if(c && now-c.t < 3600000) continue;
    sharedCache[k]={ med:(c && c.med) || null, t:now }; started++; _sharedPending++;
    let off=null, done=false;
    const finish=(med)=>{ if(done) return; done=true; try{ if(off) off(); }catch(e){} sharedCache[k]={ med, t:Date.now() };
      if(--_sharedPending<=0){ _sharedPending=0; clearTimeout(_sharedRenderT); _sharedRenderT=setTimeout(()=>softRender(), 50); } };   // v2.97
    try{ off=listen(ref("shared", k), s=>finish(s && s.exists && s.exists() ? sharedMedian((s.data()||{}).by, Date.now()) : null), ()=>finish(null)); }catch(e){ finish(null); }
    setTimeout(()=>finish(null), 15000); } }
const shopPrices0 = name => (priceLookup(name) || []).map(shopRec);   // v4.11: as if every Coles were one
function cmpModel(){ const items = state.items.filter(i => !i.checked);
  if(!sharePxOn()) return compareStores({ items, lookup:shopPrices0, maxAgeDays:60, minItems:3 });
  const stores = rcSavedStores(), chains = [...new Set(stores.map(s => shareChain(s.name)).filter(Boolean))], need = [];
  for(const i of items){ const pk = priceKey(i.name); for(const ch of chains){ const k = sharedKey(ch, pk); if(k) need.push(k); } }
  if(need.length) sharedFetch(need);
  return compareStores({ items, maxAgeDays:60, minItems:3, lookup:name => { const own = shopPrices0(name), pk = priceKey(name), meds = {};
    for(const ch of chains){ const c = sharedCache[sharedKey(ch, pk)]; if(c && c.med) meds[ch] = c.med; }
    return own.concat(sharedRecords(own, stores, meds)); } }); }
function cmpStoreLine(s, of){ const k = chainOfStore(s.name), m = k ? memb()[k] : null, p = m && m.on ? periodOf(new Date(), m.day) : null;
  const ten = (p && !m.used[p.key]) ? ` · ${tf("{pct}% off with your {chain} shop: about {x}", { pct:m.pct, chain:esc(CHAINS[k].short), x:priceMoney(Math.max(0, s.total - Math.min(m.cap, s.total * m.pct / 100))) })}` : "";
  const st = s.id ? storeById(s.id) : null, here = storeCoord(st), home = storeLocs.home;
  const km = (here && home) ? ` · ${tf("{x} km from home", { x:(distM(home, here) / 1000).toFixed(distM(home, here) < 10000 ? 1 : 0) })}` : "";
  return `<div class="cmprow"><span class="cmp-n">${esc(s.name)}<span class="cmp-s">${tf("{n} of {of} priced", { n:s.n, of })}${s.shared ? tf(" · {n} from other households", { n:s.shared }) : ""}${km}${ten}</span></span><span class="cmp-p">${priceMoney(s.total)}</span></div>`; }
function cmpSheetHTML(){ const c = cmpModel(), b = c.best;
  return `<div class="sheet-bg" id="cmpBg"><div class="sheet" id="cmpSheet" role="dialog" aria-labelledby="cmpTitle">
    <div class="disp" id="cmpTitle" style="font-weight:800;font-size:17px;margin-bottom:4px">${t("Which store is cheaper")}</div>
    <div class="hint" style="text-align:left;margin:0 0 10px">${c.of ? (c.of === 1 ? t("For the 1 thing still to buy, from what you paid in the last 60 days. Stores are compared only on what both have prices for.") : tf("For the {n} things still to buy, from what you paid in the last 60 days. Stores are compared only on what both have prices for.", { n:c.of })) : t("Nothing is on the list to buy yet — add things, and this compares the stores you have receipts from.")}</div>
    ${b ? `<div class="cmpbest">${tf("{a} is about {x} cheaper than {b} on the {n} things both have prices for ({lo} against {hi}).", { a:esc(b.cheaper), x:priceMoney(b.diff), b:esc(b.dearer), n:b.n, lo:priceMoney(b.lo), hi:priceMoney(b.hi) })}</div>` : `<div class="cmpbest">${t("Not enough prices yet to compare two stores on the same things — reading a receipt from each store fills this in.")}</div>`}
    ${c.stores.length ? `<div class="cmprows">${c.stores.map(s => cmpStoreLine(s, c.of)).join("")}</div>` : ""}
    <div style="display:flex;gap:8px;margin-top:12px"><button class="optaction" id="cmpClose" style="margin-top:0">${t("Close")}</button></div>
  </div></div>`; }
function cmpHidden(){ try{ return localStorage.getItem("ml_cmphide") === dayKey(new Date()); }catch(e){ return false; } }
/* The Shop card: before a shop (nothing in the cart yet), when one store is worth it on enough of the list, and not put
   away today. */
function cmpCardHTML(){ if(cmpHidden() || state.items.some(i => i.checked)) return "";
  const c = cmpModel(), b = c.best; if(!worthIt(b)) return "";
  return `<div class="installcard cmpcard" id="cmpCard" role="note">
    <div class="ic-t">${tf("Cheaper at {x}", { x:esc(b.cheaper) })}</div>
    <div class="ic-b">${tf("About {x} less than {b} for {n} of the {of} things on your list, from your receipts.", { x:priceMoney(b.diff), b:esc(b.dearer), n:b.n, of:c.of })}</div>
    <div class="ic-btns"><button class="newlist" id="cmpCardGo">${t("Compare")}</button><button class="optaction" id="cmpCardHide">${t("Not today")}</button></div>
  </div>`; }
function wireCmp(){
  const g = app.querySelector("#cmpCardGo"); if(g) g.onclick = () => { cmpOpen = true; render(); };
  const h = app.querySelector("#cmpCardHide"); if(h) h.onclick = () => { try{ localStorage.setItem("ml_cmphide", dayKey(new Date())); }catch(e){} render(); };
  const o = app.querySelector("#optCompare"); if(o) o.onclick = () => { cmpOpen = true; render(); };
  const c = app.querySelector("#cmpClose"); if(c) c.onclick = () => { cmpOpen = false; render(); };
  const bg = app.querySelector("#cmpBg"); if(bg) bg.onclick = e => { if(e.target === bg){ cmpOpen = false; render(); } };
}
/* v2.24 What we spend (R20) — the logic is js/spend.js. The log lives in the list (state.spend), shared only with the
   people on it, like the prices it comes from. */
var spendOpen = false, spendM = "";   // the sheet, and the month it shows ("" = the latest). var: render() reads them at boot
/* v2.26 your look on your other phones (plan item 7); v3.46 removed the sending — a style does it now. lookKeys is what a
   style holds: what an appearance slot holds, never data, and no value over 2,000 characters, at most 30,000 in all, so the
   list stays small. */
function lookKeys(){ const o = appearanceSnapshot(), out = {}; let n = 0;
  for(const k of Object.keys(o).sort()){ const v = String(o[k]); if(v.length > 2000 || n + v.length > 30000) continue; out[k] = v; n += v.length; }
  return out; }
/* v3.41 (the household: "push my current style and colour to all users"): the look can also be given to EVERY phone on the list —
   kept in the list as state.looks["*"] (by whom, when, the look's keys). Each phone that has not taken that version yet takes it
   by itself, once, when nothing is in hand (no sheet, no typing): its look is replaced and the app reloads. Only the look
   travels (what an appearance slot holds), never data or preferences. ml_lookall: the version this phone took or sent. */
function lookAllSeen(){ try{ return +localStorage.getItem("ml_lookall") || 0; }catch(e){ return 0; } }
function lookAllSeenSet(at){ try{ localStorage.setItem("ml_lookall", String(at)); }catch(e){} }
/* v3.42 (the household: "only allow the owner (me) to push a new look to every phone"): the owner is whoever first gave a look to
   every phone (looks["*"].by), or, until someone has, the list's first member.
   v3.47 (the household: "do the do later — who made a style"): where the list keeps its styles as records (styles/{id}), the owner
   is an account: styles/_list.owner, claimed once by the phone of the person named above and checked by the database rules. */
/* likes and dislikes (js/social.js): on once the database has let this phone read them; ml_soc is this phone's choice, "l" for the list only */
function socOn(){ try{ return localStorage.getItem("ml_soc_on")==="1"; }catch(e){ return false; } }
function socPick(){ try{ return localStorage.getItem("ml_soc")||""; }catch(e){ return ""; } }
function myUid(){ try{ return (_auth && _auth.currentUser && _auth.currentUser.uid) || ""; }catch(e){ return ""; } }
function styMeta(){ const r = _styRecs && _styRecs.get("_list"); return (r && typeof r === "object" && r.owner) ? r : null; }
function lookOwner(){ const M = styMeta(); if(M) return String(M.ownerName || "") || null;
  const L = state.looks && state.looks["*"]; if(L && L.by) return String(L.by); return (state.members || [])[0] || null; }
function lookAllMine(){ const M = styMeta(); if(M) return !!myUid() && M.owner === myUid();
  const o = (() => { const L = state.looks && state.looks["*"]; if(L && L.by) return String(L.by); return (state.members || [])[0] || null; })();
  return !!me && (!o || o === me); }
function lookAllCheck(){ if(addOpen || editing || typingNow() || optOpen) return;   // later: when nothing is in hand
  myLooksToStyles(); styleAdoptSent();
  /* v3.44 (the household: "I want to be able to define different styles and push them to all phones. And make a default style."):
     a phone that picked a style follows that style instead of the default.
     v3.46 (the household: "I still want each user's look to be kept for each user"): a phone whose look was changed by hand since
     it last put a style on (its signature, ml_mystyle.h, no longer matches) keeps that look — the default and its style's
     changes are marked seen, never put on. Picking a style (Settings › Look, the ⋯ menu) follows again.
     v3.48: there are no styles kept only on this phone any more (they became the list's). */
  const S = stylesGet(), m = myStyleGet();
  if(m.pend || !m.h){ m.pend = 0; m.h = lookSig(); myStyleSet(m); }   // the first start of v3.46 (a style just put on: taken as the app starts, v3.74)
  const own = lookSig() !== m.h, D = styleDefault();
  if(m.id){ const s = styleFind(m.id);
    if(s && s.id !== S.def){ if(D && +D.at > lookAllSeen()) lookAllSeenSet(+D.at);   // the default's changes are not for this phone
      if(+s.at > m.at){ m.at = +s.at; myStyleSet(m); if(!own && !sameLook(s.keys)) styleWear(s.keys); }   // its style was changed
      return; }
    m.id = ""; m.at = 0; myStyleSet(m);   // its style was deleted, or became the default: it follows the default again
    if(!own && D && !sameLook(D.keys)){ lookAllSeenSet(+D.at || Date.now()); styleWear(D.keys); return; }   // and wears it now (the default's version was marked seen while it wore its own)
  }
  if(!D || (+D.at || 0) <= lookAllSeen()) return;
  lookAllSeenSet(+D.at);
  if(own || sameLook(D.keys)) return;   // its own look is kept (v3.46); or it already looks like that
  styleWear(D.keys); }
/* v3.46: what a look is, for "changed by hand": every look key. v4.11 (O: "I want to keep the style in the look"): the few that are preferences (Sort, Sound, Smart
   add, how History is grouped, using the location) are no longer in a style at all: they are in both exclude lists. A style saved before still holds them: they are
   neither put on (applyStoredAppearance) nor compared (sameLook). */
function lookSig(){ const o = lookKeys(), ks = Object.keys(o).sort(); let h = 5381; const str = JSON.stringify(ks.map(k => [k, o[k]]));
  for(let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h >>> 0); }
function lookOwn(){ const m = myStyleGet(); return !!m.h && !m.pend && lookSig() !== m.h; }   // v3.46: this phone wears its own look
function styleWear(keys){ const m = myStyleGet(); m.pend = 1; myStyleSet(m); applyStoredAppearance(keys); }   // reloads; the signature is taken at the next start
/* v3.46 (the household: "rethink how to store looks vs styles — remove looks and call it styles"): v2.26's "Send this look to my
   other phones" (state.looks[name]) is gone — a style does it. A look someone sent before becomes their style, named after them,
   once (if the list has room), and the sent copy is taken out. */
function styleAdoptSent(){ if(!me || !state.looks) return; const L = state.looks[me]; if(!L || typeof L !== "object") return;
  if(_styMode === "wait") return;   // v3.47: not before the list's styles have been read
  const S = stylesGet(), keys = (L.keys && typeof L.keys === "object") ? L.keys : null;
  const same = keys && S.list.some(s => keysEq(s.keys, keys));
  if(keys && !same){ if(S.list.length >= STYLE_MAX) return;   // no room: kept as it is until there is
    let name = String(me).slice(0, 24), n = 2; while(S.list.some(s => s.name.toLowerCase() === name.toLowerCase())) name = String(me).slice(0, 20) + " " + (n++);
    if(!styleWrite({ id:uid(), name, keys, at:+L.at || Date.now(), by:me })) return; }
  const looks = Object.assign({}, state.looks); delete looks[me]; state.looks = looks; save(); }
function keysEq(a, b){ return JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b || {}).sort()); }
/* v3.44 (the household: "I want to be able to define different styles and push them to all phones. And make a default style."):
   the list's styles live in state.looks["#styles"] = { at, by, def, list:[{ id, name, keys, at, by }] }; this phone's pick in ml_mystyle.
   v3.46: anyone saves styles (by: who made it); the one who made a style, or the owner, changes or deletes it; only the owner
   picks the default.
   v3.47 (the household: "do the do later"): where the database allows it (the rules the owner publishes), each style is its own
   record, lists/{code}/styles/{id} = { id, name, keys, at, by, uid } (a removal: { …, gone }), made by an account (uid) — only
   that account or the owner's can change it, and two people saving at once no longer overwrite each other; styles/_list =
   { owner (an account), ownerName, def, at }, changed by the owner only. Until the rules are published the styles stay in the
   list record as in v3.46 (_styMode "doc"). looks["*"] is still written for phones on v3.41–v3.46. */
const STYLE_MAX = 16;
var _docAny = "";    // v3.64: the list whose record has arrived at all (cache or server) — another list's adds wait for it
var _docSeen = "";   // v3.52: the list whose record has come from the server (styles are copied into a list only after that)
var _styRecs = null, _styOff = null, _styFor = "", _styMode = "doc", _stySrv = false, _styNo = "", _stySig = "";   // var: boot-order rule. _styMode: "doc" | "wait" (listening, no answer yet) | "recs"
function stylesStop(){ if(_styOff){ try{ _styOff(); }catch(e){} } _styOff = null; _styFor = ""; _styRecs = null; _styMode = "doc"; _stySrv = false; _stySig = ""; }
function stylesStart(){ if(!canSplit() || !listCode || !configured || _styNo === listCode) return; if(_styOff && _styFor === listCode) return;   // _styNo: refused for this list (rules not published) — not asked again on every list change this session
  stylesStop(); const code = listCode, c = col("lists", code, "styles"); if(!c) return;
  _styFor = code; _styMode = "wait";
  _styOff = listenAll(c, snap => { if(listCode !== code) return;
    const m = new Map(); snap.docs.forEach(d => { const x = d.data(); if(x && typeof x === "object") m.set(d.id, x); });
    const sig = JSON.stringify([...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1)), was = _styMode === "recs" && _stySig === sig;
    _styRecs = m; _styMode = "recs"; _stySig = sig; if(!snap.metadata.fromCache && !_stySrv && myUid()){ _stySrv = true; stylesMigrate(code); }
    if(was) return;   // a snapshot that changes nothing (metadata, an echo) redraws nothing
    if(typingNow()) softRender(); else renderKeepingAdd(); },   // never under a field being typed in (lesson 95)
    err => { if(listCode !== code) return; console.warn("[styles] records refused — kept in the list record", err && (err.code || err.message)); _styOff = null; _styRecs = null; _styMode = "doc"; _styNo = code; renderKeepingAdd(); }, { includeMetadataChanges:true }); }
/* v3.47: the first time the records are readable, the list record's styles (v3.44–v3.46) become records — each made by the
   account of the phone that saved it when that is this phone, else by nobody (then the owner alone changes it) — and the phone of
   the person who was the owner claims styles/_list, with the default as it was. */
function stylesMigrate(code){ const u = myUid(); if(!u || listCode !== code) return;
  const has = [..._styRecs.keys()].some(k => k !== "_list"), D = state.looks && state.looks["#styles"], L = state.looks && state.looks["*"];
  const legacy = (D && Array.isArray(D.list)) ? D.list.filter(s => s && s.id && s.name && s.keys && typeof s.keys === "object") : [];
  if(!has) legacy.slice(0, STYLE_MAX).forEach(s => styleRecPut({ id:String(s.id), name:String(s.name).slice(0, 40), keys:s.keys, at:+s.at || Date.now(), by:String(s.by || (L && L.by) || ""), uid:(s.by && s.by === me) ? u : "" }, true));
  if(!styMeta() && lookAllMine()) styleRecPut({ id:"_list", owner:u, ownerName:String(me || "").slice(0, 60), def:(D && legacy.some(s => s.id === D.def)) ? String(D.def) : "", at:+(L && L.at) || Date.now() }, true); }
/* quiet: the move (another phone may have moved that style first) */
function styleRecPut(r, quiet){ const rec = Object.assign({}, r); if(_styRecs) _styRecs.set(rec.id, rec);   // shown at once; the listener brings the server's word
  const code = listCode; put(ref("lists", code, "styles", rec.id), rec).catch(e => { console.warn("[styles] not saved", e && (e.code || e.message));
    if(listCode === code && !quiet) showToast(/permission/i.test(String(e && (e.code || e.message))) ? t("Not saved: only the one who made that style, or the list's owner, can change it") : t("The style was not saved — try again")); }); }
/* v3.52: each phone keeps a library (ml_stylelib) of every style it has seen on any list, with tombstones for deletions,
   the default and the look for every phone. stylesSync() folds the open list into it and copies it back into that list. */
function libGet(){ let o = null; try{ o = JSON.parse(localStorage.getItem("ml_stylelib") || "null"); }catch(e){ o = null; }
  if(o) return libNorm(o);
  /* the first time: every list this phone has kept (its cache) gives its styles */
  let L = libEmpty();
  getLists().forEach(l => { try{ const c = JSON.parse(localStorage.getItem("ml_cache_" + l.code) || "null"); const lk = c && c.looks; if(lk && typeof lk === "object") L = libFold(L, lk["#styles"], lk["*"]); }catch(e){} });
  if(state.looks) L = libFold(L, state.looks["#styles"], state.looks["*"]);
  libSave(L); return L; }
function libSave(L){ try{ localStorage.setItem("ml_stylelib", JSON.stringify(L)); }catch(e){} }
/* v3.52 (the household: "if I define a style, the style applies to all the lists"): this list's styles go into the phone's library,
   and the library's go into this list — the same styles, default and look-for-every-phone on every list this phone opens. Only
   once the list's record has come from the server (never over what it does not know yet), never while typing, and only when
   something differs (no write loop: the fold only ever moves forward). */
const _stySyncTried = new Set();   // records this session already tried to write (a refused write is not retried on every redraw)
function stylesSync(){ if(!me || !listCode || typingNow() || _styMode === "wait") return;
  if(configured && _docSeen !== listCode) return;
  const lk = state.looks || {}, star = lk["*"];
  let S;
  if(_styMode === "recs" && _styRecs){ const M = styMeta(), recs = [..._styRecs.values()].filter(r => r && r.id && r.id !== "_list"), tomb = {};
    recs.filter(r => r.gone).forEach(r => { tomb[r.id] = +r.gone || +r.at || 1; });
    S = { list: recs.filter(r => !r.gone), tomb, def: M ? String(M.def || "") : "", defAt: M ? (+M.at || 0) : 0 }; }
  else S = lk["#styles"];
  const was = libGet(), L = libFold(was, S, star); if(JSON.stringify(L) !== JSON.stringify(was)) libSave(L);
  const want = libWant(L), needStar = !!(L.star && (!star || +L.star.at > (+star.at || 0)));
  if(_styMode === "recs" && _styRecs){
    if(!_stySrv) return;   // not before stylesMigrate has moved the list record's styles (it gives each its maker's account)
    if(lookAllMine()){   // where the styles are records (the published v3.47 rules), the owner's phone copies them in
      want.list.forEach(s => { const r = _styRecs.get(s.id), k = s.id + "|" + s.at; if(_stySyncTried.has(k) || (r && !r.gone && +r.at >= +s.at)) return;
        _stySyncTried.add(k); styleRecPut({ id:s.id, name:String(s.name).slice(0, 40), keys:s.keys, at:+s.at, by:String(s.by || "").slice(0, 60), uid: r ? String(r.uid || "") : ((s.by && s.by === me) ? myUid() : "") }, true); });
      Object.entries(want.tomb).forEach(([id, at]) => { const r = _styRecs.get(id), k = id + "|gone|" + at; if(!r || r.gone || +r.at > +at || _stySyncTried.has(k)) return;
        _stySyncTried.add(k); styleRecPut(Object.assign({}, r, { gone:+at }), true); });
      const M = styMeta(), k = "_list|" + want.def + "|" + want.defAt;
      if((M ? String(M.def || "") : "") !== want.def && want.defAt > (M ? (+M.at || 0) : 0) && !_stySyncTried.has(k)){ _stySyncTried.add(k);
        styleRecPut({ id:"_list", owner:(M && M.owner) || myUid(), ownerName:String((M && M.ownerName) || me || "").slice(0, 60), def:want.def, at:want.defAt }, true); } }
    if(needStar){ state.looks = Object.assign({}, lk, { "*":L.star }); save(); }
    return; }
  if(sameStyles(S, want) && !needStar) return;
  const looks = Object.assign({}, lk);
  if(!sameStyles(S, want)) looks["#styles"] = { at:Date.now(), by:me, def:want.def, defAt:want.defAt, tomb:want.tomb, list:want.list };
  if(needStar) looks["*"] = L.star;
  if(JSON.stringify(looks).length > 150000) return;   // never a list record too big to save
  state.looks = looks; save(); softRender(); }
function stylesGet(){
  if(_styMode === "recs" && _styRecs){ const M = styMeta();
    const list = [..._styRecs.values()].filter(s => s && s.id && s.id !== "_list" && !s.gone && s.name && s.keys && typeof s.keys === "object").sort((a, b) => (+a.at || 0) - (+b.at || 0)).slice(0, STYLE_MAX);
    return { def: (M && list.some(s => s.id === M.def)) ? M.def : "", list }; }
  const S = state.looks && state.looks["#styles"]; const list = (S && Array.isArray(S.list)) ? S.list.filter(s => s && s.id && s.name && s.keys && typeof s.keys === "object") : [];
  return { def: (S && list.some(s => s.id === S.def)) ? S.def : "", list }; }
/* v3.74 (the household: "the star one should be the first"): the styles as they are shown — the default first, the others in the
   order they are kept. Only for showing: the kept order is what the lists share, and it does not change. */
function stylesShown(){ const S = stylesGet(), l = S.list.filter(s => s.id === S.def).concat(S.list.filter(s => s.id !== S.def)); return l.concat(readyStyles().filter(r => !l.some(s => s.id === r.id))); }
function styleFind(id){ return stylesGet().list.find(s => s.id === id) || readyStyles().find(s => s.id === id) || null; }
/* v4.12 (O: "I like the light and dark theme of Claude, create a new style matching both and add them as new styles called Claude light and Claude dark"): two styles that
   come with the app. They stand in the row after the list's own and are written nowhere: not in the list, so they take none of its 16 places and an older phone never
   meets them. They set colours, corners and nothing else: how many tiles across, the headings, the icons stay as this phone has them (a style of the list carries those
   too). `at` goes up when one changes, and the phones that wear it take it again. Made the default (★), one is written in the list like any other, under the same id.
   Their name belongs to another company: to be renamed before the app is in a store. */
const LOOK_PAINT = /^ml_(theme|pal|wall|wallpos|fill|fill_v141|accent|textcol|textscope|tilebg|tilebrd|tiletext|utilebg|utilebrd|utiletext|epillbg|epillbrd|epilltext|cattext|cathdbg|cathdbrd|reghdtext|reghdbg|reghdbrd|topbar|topbara|navbar|navbara|srchbar|srchbara|toptile|navsel|tilerad|eprad|addcol|[a-z_]+shade|[a-z]*calm(col)?|lk_[a-z]+_(bg|text|ptext|pbg|pbrd|rad|alpha))$/;
const READY = [["claude-light", "Claude light", { ml_theme:"light" }], ["claude-dark", "Claude dark", { ml_theme:"dark" }]], READY_AT = 1;
function readyStyles(){ const now = lookKeys(), kept = {}; for(const k in now) if(!LOOK_PAINT.test(k)) kept[k] = now[k];
  return READY.map(([id, name, o]) => ({ id, name, at:READY_AT, by:"", ready:1, keys:Object.assign({}, kept, { ml_pal:"claude", ml_wall:"", ml_fill:"empty", ml_fill_v141:"1", ml_tilerad:"18" }, o) })); }
/* the default: its look and its version (when it, or the choice of it, last changed) */
function styleDefault(){ if(_styMode === "recs"){ const S = stylesGet(), M = styMeta(), s = S.def ? S.list.find(x => x.id === S.def) : null;
    return s ? { keys:s.keys, at:Math.max(+s.at || 0, +(M && M.at) || 0) } : null; }
  if(_styMode === "wait") return null;   // not before the list's styles have been read
  const L = state.looks && state.looks["*"]; return (L && L.keys && typeof L.keys === "object") ? { keys:L.keys, at:+L.at || 0 } : null; }
/* v3.48 (the household: "the save on this phone looks superfluous: doing the same as styles"): v3.47's styles kept on this phone
   (ml_mystyles), and any appearance slot not moved yet, become the list's styles, made by this phone's person — once, when this
   phone has a name and the list's styles have been read. A look the list already has, or past its 16 styles, is left out; a
   phone that wore one of them follows its new style. */
function myLooksToStyles(){ if(!me || _styMode === "wait") return;
  try{ if(localStorage.getItem("ml_appmig348") === "1") return; }catch(e){ return; }
  const found = [], rd = k => { try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } };
  const mine = rd("ml_mystyles"); if(Array.isArray(mine)) mine.forEach(x => { if(x && x.name && x.keys && typeof x.keys === "object") found.push({ old:String(x.id || ""), name:String(x.name), keys:x.keys }); });
  const slots = localStorage.getItem("ml_appmig347") === "1" ? null : rd("ml_appslots");
  if(Array.isArray(slots)) slots.slice(0, 9).forEach((x, i) => { if(!x || typeof x !== "object" || x.__preset) return;
    const keys = {}; Object.keys(x).forEach(k => { if(k.indexOf("ml_") === 0 && !APP_EXCLUDE.test(k) && typeof x[k] === "string") keys[k] = x[k]; });
    if(Object.keys(keys).length) found.push({ old:"", name:String(i + 1), keys }); });
  const S = stylesGet(), names = S.list.map(x => x.name.toLowerCase()); let n = S.list.length, wrote = false;
  found.forEach(f => { if(S.list.some(x => keysEq(x.keys, f.keys)) || n >= STYLE_MAX) return;
    const base = /^\d+$/.test(f.name) ? String(me).slice(0, 20) + " " + f.name : f.name.slice(0, 24); let name = base, k = 2;
    while(names.includes(name.toLowerCase())) name = base.slice(0, 20) + " " + (k++);
    const st = { id:uid(), name, keys:f.keys, at:Date.now(), by:me };
    if(!styleWrite(st)) return; names.push(name.toLowerCase()); S.list.push(st); n++; wrote = true; });
  const m = myStyleGet(); if(/^l:/.test(m.id)){ const f = found.find(x => x.old === m.id), to = f ? S.list.find(x => keysEq(x.keys, f.keys)) : null; m.id = to ? to.id : ""; myStyleSet(m); }
  try{ ["ml_mystyles", "ml_appslots", "ml_appsel", "ml_appstart"].forEach(k => localStorage.removeItem(k)); localStorage.setItem("ml_appmig347", "1"); localStorage.setItem("ml_appmig348", "1"); }catch(e){}
  if(wrote){ save(); renderKeepingAdd(); } }
function myStyleGet(){ try{ const o = JSON.parse(localStorage.getItem("ml_mystyle") || "null"); return (o && typeof o === "object") ? { id:String(o.id || ""), at:+o.at || 0, h:String(o.h || ""), pend:o.pend ? 1 : 0 } : { id:"", at:0, h:"", pend:0 }; }catch(e){ return { id:"", at:0, h:"", pend:0 }; } }
function myStyleSet(o){ try{ localStorage.setItem("ml_mystyle", JSON.stringify({ id:o.id || "", at:+o.at || 0, h:o.h || "", pend:o.pend ? 1 : 0 })); }catch(e){} }
function myStyleFollow(id, at){ myStyleSet({ id:id || "", at:+at || 0, h:lookSig(), pend:0 }); }   // this phone wears that style now, as it is
function sameLook(keys){ const cur = lookKeys(), a = Object.keys(keys || {}).filter(k => !APP_EXCLUDE.test(k)), b = Object.keys(cur); return a.length === b.length && a.every(k => cur[k] === keys[k]); }
function styleBy(s){ return String((s && s.by) || lookOwner() || ""); }   // v3.46: styles from v3.44–v3.45 are the owner's
function styleCanEdit(s){ if(!s || !me || s.ready) return false;
  if(_styMode === "recs") return lookAllMine() || (!!s.uid && s.uid === myUid());   // v3.47: the account that made it, or the owner's
  return lookAllMine() || styleBy(s) === me; }
/* one style written where the list keeps them (a record, or the list record's list) — false when it could not be */
function styleWrite(s){
  if(_styMode === "recs"){ const old = _styRecs.get(s.id), rec = { id:s.id, name:String(s.name).slice(0, 40), keys:s.keys, at:+s.at || Date.now(), by:String(s.by || me || "").slice(0, 60), uid:old ? String(old.uid || "") : myUid() };
    if(s.gone) rec.gone = Date.now(); styleRecPut(rec); return true; }
  const S = stylesGet(), list = S.list.filter(x => x.id !== s.id); if(!s.gone) list.push({ id:s.id, name:s.name, keys:s.keys, at:s.at, by:s.by || me });
  const keep = S.list.map(x => x.id).filter(id => list.some(x => x.id === id)).concat(list.filter(x => !S.list.some(y => y.id === x.id)).map(x => x.id));   // the order kept
  return stylesWrite({ def:(s.gone && S.def === s.id) ? "" : S.def, list:keep.map(id => list.find(x => x.id === id)) }); }
function stylesWrite(S){ const list = S.list.slice(0, STYLE_MAX); if(JSON.stringify(list).length > 120000){ showToast("Too many styles to keep — delete one first"); return false; }
  const old = (state.looks && state.looks["#styles"]) || {}, now = Date.now(), tomb = Object.assign({}, (old.tomb && typeof old.tomb === "object") ? old.tomb : {});
  (Array.isArray(old.list) ? old.list : []).forEach(s => { if(s && s.id && !list.some(x => x.id === s.id)) tomb[s.id] = now; });   // v3.52: a deleted style stays deleted on every list
  const def = S.def || "", defAt = def !== String(old.def || "") ? now : (+old.defAt || 0);   // v3.52: when the default last changed
  state.looks = Object.assign({}, state.looks, { "#styles":{ at:now, by:me, def, defAt, tomb, list } });
  try{ libSave(libFold(libGet(), state.looks["#styles"], state.looks["*"])); }catch(e){}
  return true; }
/* the look worn now, written as the style s; the phone follows it, and if that look was its own it is not "Your own" any more */
function styleKeepLook(s){ const S = stylesGet(), own = lookOwn(); if(!styleWrite(s)) return false;
  if(S.def === s.id) lookDefaultPush(s);   // the default changed: every phone that follows it takes it again
  myStyleFollow(S.def === s.id ? "" : s.id, s.at);
  if(own) ownForget(); chipMenu = "";
  save(); render(); showToast(tf("Saved the style “{x}”", { x:s.name })); return true; }
function lookDefaultPush(s){ const at = Date.now(); state.looks = Object.assign({}, state.looks, { "*":{ at, keys:s.keys, by:lookOwner() || me } }); lookAllSeenSet(at); }   // "*" is what phones on v3.41–v3.46 (and the list record's styles) take
function styleSetDef(id){ if(_styMode === "recs"){ const M = styMeta(); styleRecPut({ id:"_list", owner:(M && M.owner) || myUid(), ownerName:String((M && M.ownerName) || me || "").slice(0, 60), def:id, at:Date.now() }); return true; }
  const S = stylesGet(); S.def = id; return stylesWrite(S); }
function styleMakeDefault(id){ if(!lookAllMine()) return; const s = styleFind(id); if(!s) return;
  if(!confirm(tf("Every phone on this list that has not picked another style or made its own takes “{x}”. Make it the default?", { x:s.name }))) return;
  if(s.ready){ if(stylesGet().list.length >= STYLE_MAX){ showToast(tf("Up to {n} styles — delete one first", { n:STYLE_MAX })); return; }   // the default is kept in the list, for every phone
    if(!styleWrite({ id, name:s.name, keys:s.keys, at:Date.now(), by:me })) return; }
  if(!styleSetDef(id)) return;
  lookDefaultPush(s); save(); chipMenu = "";
  showToast(tf("“{x}” is the default style", { x:s.name }));
  if(!sameLook(s.keys)) stylePutOn("", 0, s.keys); else { myStyleFollow("", 0); render(); } }
function styleUpdate(id){ const s = styleFind(id); if(!s || !styleCanEdit(s)) return;
  if(!confirm(tf("Replace the style “{x}” with your look now?", { x:s.name }))) return;
  styleKeepLook(Object.assign({}, s, { keys:lookKeys(), at:Date.now() })); }
/* v3.74: "Update with Your own" on the style worn, while a look of your own is kept beside it: that look becomes the style */
function styleUpdateOwn(id){ const s = styleFind(id), o = ownGet(), def = stylesGet().def === id; if(!s || !styleCanEdit(s)) return;
  if(!o){ showToast("Nothing to update with yet. Change something in the look first."); return; }
  if(!confirm(tf("Replace the style “{x}” with your own look? Phones using it change too.", { x:s.name }))) return;
  const n = Object.assign({}, s, { keys:o.keys, at:Date.now() }); if(!styleWrite(n)) return;
  if(def) lookDefaultPush(n); ownForget(); save();
  myStyleSet({ id:def ? "" : id, at:def ? 0 : n.at, h:"", pend:1 }); applyStoredAppearance(n.keys); }
/* v3.74: asked twice on its own button (chipMenu "del"), not by a pop-up. The last style stays. When the owner deletes the ★ style the
   next one takes the ★ (the button says which), so there is always a default. This phone wore the deleted one: it goes to the ★. */
function styleHeir(id){ return (stylesGet().def === id && lookAllMine()) ? stylesGet().list.find(s => s.id !== id) || null : null; }
function styleDelete(id){ const s = styleFind(id); if(!s || !styleCanEdit(s)) return;
  if(stylesGet().list.length < 2){ showToast("Keep at least one style."); return; }
  const heir = styleHeir(id);
  if(!styleWrite(Object.assign({}, s, { gone:true }))) return;
  if(heir){ if(!styleSetDef(heir.id)) return; lookDefaultPush(heir); }
  chipMenu = ""; save(); const D = styleDefault();
  if(D && !lookOwn() && !sameLook(D.keys)){ myStyleSet({ id:"", at:0, h:"", pend:1 }); applyStoredAppearance(D.keys); } else render(); }
function styleUse(id){ const S = stylesGet(), D = styleDefault();
  if(D && +D.at > lookAllSeen()) lookAllSeenSet(+D.at);   // what the default is now has been seen here
  const s = id ? styleFind(id) : null;
  if(id && s && id !== S.def){ if(!sameLook(s.keys)) stylePutOn(id, +s.at, s.keys); else { myStyleFollow(id, +s.at); render(); } return; }
  const keys = D && D.keys;
  if(keys && !sameLook(keys)) stylePutOn("", 0, keys); else { myStyleFollow("", 0); render(); } }
/* v3.74 (the household: "I want to make the market the factory default, across everything"; Market is their ★ style): "Reset look"
   puts the ★ style back on, and the phone follows it again. By the star, not a copy of its settings: a change to the style, or
   another style made the default, is what a reset gives from then on. A list with no ★ style: the app's own Market (MARKET_LOOK). */
function styleReset(){ if(_styMode === "wait"){ showToast("Your styles are still loading. Try again in a moment."); return; }
  const S = stylesGet(), D = styleDefault(), d = S.def ? styleFind(S.def) : null;
  if(D){ const same = sameLook(D.keys); styleUse(""); if(same) showToast(d ? tf("This phone already wears “{x}”", { x:d.name }) : t("This phone already wears the default style")); return; }
  ownKeep(); myStyleSet({ id:"", at:0, h:"", pend:1 }); applyStoredAppearance(MARKET_LOOK); }
/* v3.74 (the household: "can it be saved automatically?"; they picked the mock-up): a look changed by hand keeps itself. While the
   phone wears it, the settings are the look. When a style is put on over it, it is written to ml_myown first (this phone only,
   never the list: in both exclude lists), and "Your own" puts it back. One is kept, the last. With it goes what it was made from
   (the style, its version and its fingerprint), so that back on, changing it by hand to what it was is that style again. */
var chipMenu = "";   // the menu of the chip that is on: "" closed, "menu", "del" (Delete tapped once), "name" (naming a style). var: render reads it at boot
function ownGet(){ try{ const o = JSON.parse(localStorage.getItem("ml_myown") || "null"); return (o && o.keys && typeof o.keys === "object") ? { id:String(o.id || ""), at:+o.at || 0, h:String(o.h || ""), keys:o.keys } : null; }catch(e){ return null; } }
function ownForget(){ try{ localStorage.removeItem("ml_myown"); }catch(e){} }
function ownKeep(){ if(!lookOwn()) return; const m = myStyleGet(); try{ localStorage.setItem("ml_myown", JSON.stringify({ id:m.id, at:m.at, h:m.h, keys:lookKeys() })); }catch(e){} }
function stylePutOn(id, at, keys){ ownKeep(); myStyleSet({ id, at, h:"", pend:1 }); applyStoredAppearance(keys); }   // reloads
function ownWear(){ const o = ownGet(); if(!o || lookOwn()) return; myStyleSet({ id:o.id, at:o.at, h:o.h || "own", pend:0 }); applyStoredAppearance(o.keys); }   // reloads
/* back to the style it was made from, or the ★ style where that one is gone */
function ownDiscard(){ if(_styMode === "wait"){ showToast("Your styles are still loading. Try again in a moment."); return; }
  const id = myStyleGet().id, S = stylesGet(), s = (id && id !== S.def) ? styleFind(id) : null, D = styleDefault(); ownForget();
  if(!s && D && +D.at > lookAllSeen()) lookAllSeenSet(+D.at);
  myStyleSet({ id:s ? s.id : "", at:s ? +s.at : 0, h:"", pend:1 });
  if(s || D) applyStoredAppearance((s || D).keys); else applyStoredAppearance(MARKET_LOOK); }
/* saved under a new name from the menu; what is wrong with the name, or "" when it is done */
function ownSaveAs(v){ const name = String(v || "").trim().slice(0, 24), pool = stylesGet().list; if(!me) return "";
  if(!name) return t("Enter a name first");
  if(pool.concat(readyStyles()).some(s => s.name.toLowerCase() === name.toLowerCase())) return t("That name is taken. Pick another.");
  if(pool.length >= STYLE_MAX) return tf("Up to {n} styles — delete one first", { n:STYLE_MAX });
  styleKeepLook({ id:uid(), name, keys:lookKeys(), at:Date.now(), by:me }); return ""; }
/* v3.46: the style chips — every style on the list (★ the default, first), the one this phone wears lit. cls: the chip class
   (storechip). v3.74 (the household: "For style, why do we need another screen?"; they picked the
   mock-up): the Manage styles page is gone. A tap on a style puts it on; a tap on the one that is on opens its menu, with what this
   person may do to it. "Your own" is a chip too, after them, while the phone has a look of its own (worn, or kept under another
   style); "＋ Save mine" is gone: the look keeps itself, and its menu saves it as a style. */
function styleChipsHTML(){ const S = stylesGet(), c = "storechip", all = stylesShown(), worn = lookOwn(), has = worn || !!ownGet(); if(!all.length && !has) return "";
  const mine = myStyleGet(), cur = worn ? "" : ((mine.id && all.some(s => s.id === mine.id)) ? mine.id : S.def), s = cur ? styleFind(cur) : null, open = (worn || s) ? chipMenu : "";
  const chip = (attr, on, name) => `<button class="${c} ${on ? "on" : ""}" ${attr} aria-pressed="${on}"${on ? ` aria-expanded="${!!open}"` : ""}>${name}${on ? CHEV_SVG : ""}</button>`;
  return `<div class="stylechips" role="group" aria-label="${t("Style")}">${all.map(x => chip(`data-style-use="${esc(x.id)}"`, x.id === cur, (x.id === S.def ? "★ " : "") + esc(x.name))).join("")}${has ? chip("data-style-own", worn, t("Your own")) : ""}</div>${
    open === "name" ? `<div class="chipmenu chipname"><div class="smaddrow"><input data-chip-name type="text" maxlength="24" autocomplete="off" enterkeyhint="done" placeholder="${t("Name this style")}" aria-label="${t("Name this style")}"><button class="${c} on" data-chip="go">${t("Save")}</button></div><div class="chiperr" role="alert"></div></div>`
    : open ? `<div class="chipmenu">${worn ? ownMenuHTML() : styleMenuHTML(s, S)}</div>` : ""}`; }
const chipLine = (act, ic, label, cls) => act ? `<button data-chip="${act}"${cls ? ` class="${cls}"` : ""}>${ic}<span>${label}</span></button>` : `<div>${ic}<span>${label}</span></div>`;
function styleMenuHTML(s, S){ const isDef = s.id === S.def, owner = lookAllMine(), ed = styleCanEdit(s), heir = chipMenu === "del" ? styleHeir(s.id) : null;
  return (isDef ? chipLine("", STAR_SVG(18), t("This is the default")) : owner ? chipLine("def", STAR_SVG(18), t("Make default")) : "")
    + (ed ? chipLine("updown", REUSE_SVG(18), t("Update with Your own"))
      + chipLine(chipMenu === "del" ? "delgo" : "del", BIN_SVG(18), chipMenu !== "del" ? t("Delete") : heir ? tf("Tap again to delete {x}. {y} becomes the default.", { x:esc(s.name), y:esc(heir.name) }) : tf("Tap again to delete {x}", { x:esc(s.name) }), "red") : "")
    + (ed && owner ? "" : `<div class="chipnote">${[ed ? "" : s.ready ? t("Comes with the app.") : tf("Made by {x}.", { x:esc(styleBy(s)) }), owner ? "" : tf("Only {x} chooses the default style.", { x:esc(lookOwner()) })].filter(Boolean).join(" ")}</div>`); }
/* the style your own look was made from: the one followed, or the ★ */
function ownFrom(){ const id = myStyleGet().id; return (id && styleFind(id)) || styleFind(stylesGet().def); }
function ownMenuHTML(){ const f = ownFrom();
  return chipLine("save", SAVE_SVG(18), t("Save as a new style")) + (f && styleCanEdit(f) ? chipLine("upd", REUSE_SVG(18), tf("Update {x} with this look", { x:esc(f.name) })) : "") + chipLine("drop", BACKTO_SVG(18), t("Discard my changes"), "red"); }
function wireLook(){
  /* v3.74: a tap on a chip that is not on puts it on; on the one that is on, it opens and closes its menu. The chips are on the page twice (Settings' first
     row, and Look's, hidden there): focus goes to the one on screen */
  const show = m => { chipMenu = m; render(); const el = [...app.querySelectorAll(m === "name" ? "[data-chip-name]" : m === "del" ? '[data-chip="delgo"]' : m ? "[data-chip]" : ".stylechips .on")].find(e => e.getClientRects().length); if(el) el.focus({ preventScroll:m !== "name" }); };
  const tapOn = b => b.classList.contains("on") ? (show(chipMenu ? "" : "menu"), true) : false;
  app.querySelectorAll("[data-style-use]").forEach(b => b.onclick = () => { if(!tapOn(b)) styleUse(b.dataset.styleUse); });   // v3.44
  app.querySelectorAll("[data-style-own]").forEach(b => b.onclick = () => { if(!tapOn(b)) ownWear(); });
  const nameGo = box => { const i = box.querySelector("input"), er = ownSaveAs(i.value); if(er){ box.querySelector(".chiperr").textContent = er; i.focus(); } };
  app.querySelectorAll("[data-chip]").forEach(b => b.onclick = () => { const k = b.dataset.chip, on = app.querySelector(".stylechips .on[data-style-use]"), id = on ? on.dataset.styleUse : "", f = ownFrom();
    if(k === "save") show("name"); else if(k === "go") nameGo(b.closest(".chipmenu")); else if(k === "drop") ownDiscard(); else if(k === "upd"){ if(f) styleUpdate(f.id); }
    else if(k === "def") styleMakeDefault(id); else if(k === "updown") styleUpdateOwn(id); else if(k === "del") show("del"); else if(k === "delgo") styleDelete(id); });
  app.querySelectorAll("[data-chip-name]").forEach(i => { i.oninput = () => { i.closest(".chipmenu").querySelector(".chiperr").textContent = ""; }; i.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); nameGo(i.closest(".chipmenu")); } }; });
  const srs = app.querySelector("#styleReset"); if(srs) srs.onclick = () => styleReset();   // v3.74: one button in place of the ready looks and Factory default
  const pu = app.querySelector("#prefsUse"); if(pu) pu.onclick = () => { const P = _prefsOffer; if(!P) return; prefsSeenSet(P.at); _prefsOffer = null; prefsApply(P.keys); };   // v2.71, reloads
  const pn = app.querySelector("#prefsNo"); if(pn) pn.onclick = () => { const P = _prefsOffer; prefsSeenSet((P && P.at) || Date.now()); _prefsOffer = null; render(); };
}
/* v2.27 the aisle map editor: one line per aisle, in walking order, as the sign says it. Kept in the list for everyone. */
var amOpen = "";   // the store whose map is open. var: render() reads it at boot
var amDraft = null;   // v2.28: the box's text while the sheet is open (null = the saved map's); kept across re-renders
function amLines(id){ const m = ownMap(id) || builtMap(id); return m ? m.aisles.map(a => (a.n ? a.n + " " : "") + a.t).join("\n") : ""; }
/* v4.11: what the ticking taught, for a shop with no map of its own */
function aisleKnown(id){ const m=ownMap(id); return m ? (m.g ? "guide" : "map") : builtMap(id) ? "built" : Object.keys(aiOrder[id]||{}).length ? "learnt" : ""; }
function amLearnt(){ if(aisleKnown(amOpen)!=="learnt") return ""; return `<div class="amlearnt"><b>${t("Learnt from the order you tick things")}</b><ol>${aiSeq(aiOrder, amOpen).filter(c=>CAT(c)).map(c=>`<li>${catIcon(c, 15)} ${esc(catLabel(c))}</li>`).join("")}</ol></div>`; }
function amSheetHTML(){ const st = storeById(amOpen) || {}, has = !!((state.aislemap || {})[amOpen]);
  const tip = !onbGet().off && !onbGet().aisletip, two = amRead && amRead.other;
  return `<div class="sheet-bg" id="amBg"><div class="sheet" id="amSheet" role="dialog" aria-labelledby="amTitle">
    <div class="disp" id="amTitle" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Aisle order")} · ${esc(st.name || t("this shop"))}</div>
    ${tip ? `<div class="installcard" id="amTip" role="note"><div class="ic-t">${t("Look for the aisle guide")}</div><div class="ic-b">${t("It’s a card that hangs at the end of an aisle and lists what is where. Photograph both sides, and the app works out this shop’s aisle numbers.")}</div><div class="ic-btns"><button class="optaction" id="amTipOk">${t("Got it")}</button></div></div>` : ""}
    <div class="hint" style="text-align:left;margin:0 0 10px">${t("One line per aisle, in the order you walk the shop: its number and what is there, like “5 Pasta, rice &amp; sauces”. The list then follows the shop.")}</div>
    ${amLearnt()}<textarea id="amText" class="amtext" rows="10" spellcheck="false" aria-label="${t("Aisles, one per line")}" placeholder="${t("1 Fruit &amp; veg&#10;2 Bread, spreads &amp; cereal&#10;3 Pasta, rice &amp; sauces")}">${esc(amDraft!==null ? amDraft : amLines(amOpen))}</textarea>
    <div class="amread" role="status">${amRead ? (amRead.busy ? `<span class="spin" aria-hidden="true"></span> ${esc(t(amRead.step))}` : esc(t(amRead.err || amRead.ok || ""))) : ""}</div>
    <button class="optaction" id="amCam" style="margin-top:8px" ${amRead && amRead.busy ? "disabled" : ""}>${CAMERA_SVG(16)} ${t(two ? "Photograph the other side" : "Photograph a guide or a sign")}</button>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="newlist" id="amSave" style="margin:0">${t("Save")}</button>${has ? `<button class="optaction" id="amClear" style="margin-top:0">${t("Clear")}</button>` : ""}<button class="optaction" id="amClose" style="margin-top:0">${t("Cancel")}</button></div>
  </div></div>`; }
function amSave(text){ const id = amOpen; if(!id) return;
  const aisles = String(text || "").split(/\n+/).map(parseAisleLine).filter(Boolean).slice(0, 60);
  const m = Object.assign({}, state.aislemap || {}), old = ownMap(id), built = builtMap(id), was = old || built, words = l => l.flatMap(a => a.t.toLowerCase().split(/\s*,\s*/)), kept = was && was.g ? words(was.aisles) : [], now = words(aisles),
    g = _amGuide || now.filter(x => kept.includes(x)).length * 2 > now.length;   // still the guide while most of it is; written anew by hand, it is the household's own
  if(!old && built && aisles.length && JSON.stringify(aisles) === JSON.stringify(built.aisles)){ amShut(); render(); return; }   // the app's own, as it is: nothing to keep
  if(aisles.length) m[id] = Object.assign({ at:Date.now(), by:me || "", aisles }, g ? { g:1 } : {}); else delete m[id];
  state.aislemap = m; amShut(); save(); render();
  if(!aisles.length){ showToast(t("Aisle map cleared")); return; }
  const mapped = mapAisles(aisles, g), todo = state.items.filter(i => !i.checked), placed = todo.filter(i => mapRank(mapped, i.name, i.cat) >= 0).length;
  showToast((aisles.length === 1 ? t("Saved 1 aisle") : tf("Saved {n} aisles", { n:aisles.length })) + (todo.length ? " · " + tf("places {n} of {of} on the list", { n:placed, of:todo.length }) : "")); }
function amShut(){ amOpen = ""; amDraft = null; amRead = null; _amGuide = false; }
function amTipSeen(){ onbSet(o => { o.aisletip = 1; }); }
function wireAisleMap(){
  const o = app.querySelector("#optAisleMap"); if(o) o.onclick = () => { amShut(); amOpen = storeSel; render(); const t = app.querySelector("#amText"); if(t) t.focus(); };
  const s = app.querySelector("#amSave"); if(s) s.onclick = () => amSave((app.querySelector("#amText") || {}).value);
  const c = app.querySelector("#amClear"); if(c) c.onclick = () => { if(confirm(t("Clear this shop's aisle map?"))) amSave(""); };
  const x = app.querySelector("#amClose"); if(x) x.onclick = () => { amShut(); render(); };
  const tp = app.querySelector("#amTipOk"); if(tp) tp.onclick = () => { amKeepText(); amTipSeen(); render(); };
  const bg = app.querySelector("#amBg"); if(bg) bg.onclick = e => { if(e.target === bg){ amShut(); render(); } };
  const cam = app.querySelector("#amCam"); if(cam) cam.onclick = () => { amKeepText(); amPick(); };
  const tx = app.querySelector("#amText"); if(tx) tx.oninput = () => { amDraft = tx.value; };
}
/* The gear of Shop and of Plan opens Settings at once (O, 28 December 2026, from the gear mock-ups: 1). It was the ⋯ menu until v4.03: Style is the first row
   of Settings, Share is on the list's own row in Your lists, Save or clear this week stands under the week's days, Sort is in Settings › Shopping. */
/* v2.95 to v4.08: Edit this page let each block of Shop and Plan be moved, hidden and narrowed (ml_pagelay). v4.11 (O: "I don't think it's really necessary"): gone. A
   layout saved before is not read, on the phone or in a style, and not erased. The blocks stay, in their one order; an empty one is not drawn. */
function pageBlocksHTML(page, parts){ return `<div class="pblocks" data-page="${page}">${Object.keys(parts).filter(id => parts[id]).map(id => `<div class="pblock" data-pb="${id}"><div class="pbin">${parts[id]}</div></div>`).join("")}</div>`; }
const PB_UP_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>`;
var shopPick = false;   // v3.93: the "Which shop are you at?" sheet, from the pin in the top bar. var: render() reads it at boot
/* v4.11 (O: "super long"): Auto-detect and Home, the big ones, then where you go most; the rest are one tap away. A chain is one row. Shops that only came from a receipt are not here (js/shops.js) */
var _spAll = false;
const SP_OWN = 3;
function newShopHTML(){ return smStoreAdding ? `<div class="smaddrow"><input id="smStoreName" placeholder="${t("Shop name")}" aria-label="${t("Shop name")}" autocomplete="off" /><button class="colbtn" id="smStoreAddGo" style="width:auto;padding:0 12px">${t("Add")}</button></div>` : ""; }
/* a pick closes it. On Auto-detect it says what was found */
function shopPickHTML(){ const at = activeStore(), auto = storeSel==="auto" ? at : null, on = id => id===storeSel || (isRealStore(storeSel) && shopKey(storeSel)===id);
  const l = shopList(), big = l.filter(e=>e.chain), own = l.filter(e=>!e.chain), more = own.length-SP_OWN, cut = _spAll || more<2 ? own : own.filter((e, i)=>i<SP_OWN || on(e.key));
  const row = (id, name, sub) => `<button class="sprow1${on(id)?' on':''}" data-sm-store="${esc(id)}" aria-pressed="${on(id)}"><span>${esc(name)}</span>${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
  return `<div class="sheet-bg kbpin" id="spBg"><div class="sheet" id="spSheet" role="dialog" aria-labelledby="spTitle">
    <div class="disp" id="spTitle" style="font-weight:800;font-size:17px;margin-bottom:10px">${t("Which shop are you at?")}</div>
    <div class="sprows">${row("auto", t("Auto-detect"), auto ? storeName(auto) : "")}${row("home", t("Home"))}${[...big, ...cut].map(e=>row(e.key, e.name)).join("")}${cut.length<own.length ? `<button class="sprow1" id="spMore"><span>${tf("Show all {n}", { n:l.length })}</span></button>` : ""}${row("other", t("Other"))}
      <button class="sprow1" data-sm-storeadd aria-expanded="${smStoreAdding}"><span>${t("＋ New shop")}</span></button></div>${newShopHTML()}
    ${at && isRealStore(at.id) ? `<button class="optaction" id="spPage">${tf("{x}: its aisle order and prices", { x:esc(storeName(at)) })}</button>` : ""}
    <button class="optaction" id="spClose" style="margin-top:12px">${t("Close")}</button>
  </div></div>`; }
var smStoreAdding = false;   // v2.72: the sheet's "＋ New shop" row is showing. var: render() reads it at boot
/* v2.30 price diagnostics (item 12): every price the receipts have left in the memory, item by item — store, date,
   amount and quantity — newest first, so a wrong read can be found. Read-only. */
var priceDiagOpen = false, priceDiagQ = "";   // var: render() reads them at boot
function priceDiagHTML(){ const P = state.prices || {}, q = priceDiagQ.trim().toLowerCase();
  const keys = Object.keys(P).filter(k => !q || k.includes(q)).sort((a, b) => priceLastT(P[b]) - priceLastT(P[a]));
  const total = Object.keys(P).length, recs = Object.values(P).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
  const rows = keys.slice(0, 300).map(k => { const a = (P[k] || []).slice().sort((x, y) => (y.t || 0) - (x.t || 0));
    return `<details class="pdrow"><summary><span class="pd-n">${esc(cap(k))}</span><span class="pd-s">${a[0] ? `${priceMoney(a[0].p)} · ${esc(a[0].sn || "—")}` : ""} · ${a.length}</span></summary>
      ${a.map(r => `<div class="pdrec"><span>${esc(r.d || "")}</span><span>${esc(r.sn || "—")}${r.l ? `<small class="pd-l">${esc(r.l)}</small>` : ""}</span><span>${r.q > 1 ? r.q + "× " : ""}${esc(r.w || "")}</span><b>${priceMoney(r.p)}</b>${r.n ? `<small class="pd-note">${esc(r.n)}</small>` : ""}${(r.per && +r.u > 0) ? `<small class="pd-u">${r.per === "each" ? tf("{x} each", { x:priceMoney(r.u) }) : priceMoney(r.u) + (r.per === "kg" ? "/kg" : "/L")}</small>` : ""}</div>`).join("")}</details>`; }).join("");
  return `<div class="sheet-bg kbpin" id="pdBg"><div class="sheet" id="pdSheet" role="dialog" aria-labelledby="pdTitle">
    <div class="disp" id="pdTitle" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Price diagnostics")}</div>
    <div class="hint" style="text-align:left;margin:0 0 10px">${tf("{n} items, {p} prices from receipts, newest first. The memory keeps the last {k} prices of each item, and {max} items.", { n:total, p:recs, k:PRICE_PER_ITEM, max:PRICE_ITEMS })}</div>
    <input id="pdQ" value="${esc(priceDiagQ)}" placeholder="${t("Find an item")}" aria-label="${t("Find an item")}" autocomplete="off" style="width:100%;box-sizing:border-box;height:42px;padding:0 12px;border-radius:12px;border:none;outline:none;background:var(--chip);color:var(--text);font-size:16px" />
    <div class="pdlist">${rows || `<div class="hint" style="text-align:left;margin-top:10px">${total ? t("Nothing matches.") : t("No prices yet. Read a receipt after a shop and they appear here.")}</div>`}</div>
    ${keys.length > 300 ? `<div class="hint" style="text-align:left">${tf("Showing 300 of {n}.", { n:keys.length })}</div>` : ""}
    <div style="display:flex;gap:8px;margin-top:12px"><button class="optaction" id="pdClose" style="margin-top:0">${t("Close")}</button></div>
  </div></div>`; }
function wirePriceDiag(){
  const o = app.querySelector("#optPriceDiag"); if(o) o.onclick = () => { priceDiagOpen = true; priceDiagQ = ""; render(); };
  const q = app.querySelector("#pdQ"); if(q) q.oninput = () => { priceDiagQ = q.value;
    /* filter in place — a render would drop the keyboard (the v2.18 rule for Settings' own search) */
    const t = q.value.trim().toLowerCase(); app.querySelectorAll(".pdrow").forEach(r => { const n = (r.querySelector(".pd-n") || {}).textContent || ""; r.style.display = (!t || n.toLowerCase().includes(t)) ? "" : "none"; }); };
  const c = app.querySelector("#pdClose"); if(c) c.onclick = () => { priceDiagOpen = false; render(); };
  const bg = app.querySelector("#pdBg"); if(bg) bg.onclick = e => { if(e.target === bg){ priceDiagOpen = false; render(); } };
}
function shopPickOpen(){ shopPick = true; _spAll = false; smStoreAdding = false; render(); }
function wireShopMenu(){
  app.querySelectorAll("#shopMenu, #shopMenuP").forEach(b => b.onclick = openSettings);   // #shopMenuP is the Plan page's
  app.querySelectorAll("[data-sm-ten]").forEach(c => c.onclick = () => { cardShow = null; cardEdit = null; tenOpen(c.dataset.smTen); });   // v3.23: tenOpen renders; v3.96: in the cards' sheet
  { const a = app.querySelector("#spPage"), m = app.querySelector("#spMore"); if(m) m.onclick = () => { _spAll = true; render(); };
    if(a) a.onclick = () => { const st = activeStore(); shopPick = false; smStoreAdding = false; shopsOpen(st ? shopKey(st.id) : ""); }; const h = app.querySelector("#hShop"); if(h) h.onclick = () => { const st = activeStore(); if(st) shopsOpen(shopKey(st.id)); }; }   // v4.11: the shop's own page, with its aisle order
  /* v3.93: the top bar's own buttons. The card: at a shop, its own card comes down from the top with "Wrong card?" and a second tap puts it away
     (v3.39); anywhere else, or at a shop with no card, the sheet: the only card, else My cards, else adding one (v3.03) */
  { const c = app.querySelector("#tcCard"); if(c) c.onclick = () => { if(app.querySelector("#cardNudge")){ try{ localStorage.removeItem("ml_cardnudge"); }catch(e){} cardWrongOpen = false; } else if(view !== "plan" && cardHere().c) cardNudgeSet(); else cardShow = cardOpenTarget(cardHere().c, cardsGet()); render(); };
    const r = app.querySelector("#tcRcpt"); if(r) r.onclick = () => { rcptNudgeClear(); render(); rcPick(); };
    const p = app.querySelector("#tcShop"); if(p) p.onclick = p.matches(".ask") ? () => { _whichOpen = !_whichOpen; render(); } : shopPickOpen;   // v4.06: while "Which shop?" is asked, its shops
    const bg = app.querySelector("#spBg"), x = app.querySelector("#spClose"), shut = () => { shopPick = false; smStoreAdding = false; render(); };
    if(bg) bg.onclick = e => { if(e.target === bg) shut(); }; if(x) x.onclick = shut; }
  /* v2.72: the shop, exactly as Settings' data-opt-store */
  const smPick = v => { if(String(v).includes(":")){ const n = (state.stores||[]).length; v = pickKey(v); if((state.stores||[]).length !== n) save(); } if(v === "auto" && !useLoc){ useLoc = true; localStorage.setItem("ml_useloc", "1"); } if(storeSel !== v){ storeSel = v; localStorage.setItem("ml_store", v); locState = {checked:false,busy:false,ts:0,err:0,nearId:null,dist:Infinity}; if(v === "auto") ensureLocCheck(); } shopPick = false; render(); };
  app.querySelectorAll("[data-sm-store]").forEach(c => c.onclick = () => smPick(c.dataset.smStore));
  app.querySelectorAll("[data-sm-storeadd]").forEach(c => c.onclick = () => { smStoreAdding = !smStoreAdding; render(); const f = app.querySelector("#smStoreName"); if(f) f.focus(); });
  const sn = app.querySelector("#smStoreName"), sg = app.querySelector("#smStoreAddGo");
  const smAdd = () => { const name = String((sn && sn.value) || "").trim(); if(!name) return;
    const ns = { id:"c"+uid().slice(0,6), name, aisles:[] }; state.stores = [...(state.stores||[]), ns]; smStoreAdding = false; save(); smPick(ns.id); };
  if(sg) sg.onclick = smAdd;
  if(sn) sn.onkeydown = e => { if(e.key === "Enter"){ e.preventDefault(); smAdd(); } };
}
/* v2.28 map a shop by photographing its signs: /api/aisle reads the aisle's number and what the sign lists, and the line joins the end of the box — walk the shop
   once, a photo per sign. v4.12 (O: "find aisle guide at end of aisle and photograph both side for app to figure out aisle numbers"): the same button reads the shop's
   aisle guide, whose two sides list every product with its aisle. Each side is sorted into the lines by aisle (guideJoin, js/aisles.js), to be checked and changed in the
   box before Save. The wait shows its step and always ends (75 s a photo), and at most 60 photos a day per phone (ml_aisleday). */
const AISLE_DAY_CAP = 60;
var amRead = null;   // null | { busy:true, step } | { err } | { ok, other: a guide's first side is read }, under the box. var: render() reads it at boot
var _amGuide = false;   // a side of a guide was read in this sheet
function aisleToday(){ try{ const o=JSON.parse(localStorage.getItem("ml_aisleday")||"{}"); return o.d===dayKey(new Date()) ? (+o.n||0) : 0; }catch(e){ return 0; } }
function aisleCount(){ try{ localStorage.setItem("ml_aisleday", JSON.stringify({ d:dayKey(new Date()), n:aisleToday()+1 })); }catch(e){} }
function amPick(){ photoFrom("The aisle guide or a sign", fs=>amReadPhotos(fs.slice(0, 6)), true, "Both sides of the guide can be chosen at once."); }
function amKeepText(){ const t=app.querySelector("#amText"); if(t) amDraft=t.value; }
function amReadPhotos(files){ amTipSeen(); const id=amOpen, got={ sides:amRead && amRead.other ? 1 : 0, lost:[] }; let k=0;
  const next=()=>{ if(amOpen!==id || k>=files.length) return; amReadSign(files[k++], got, files.length>1 ? { n:k, of:files.length } : null).then(ok=>{ if(ok) next(); }); }; next(); }
function amErr(c){ return c==="signin" ? "This phone isn't signed in yet. Check your connection and try again."
  : c==="appcheck" ? "The app couldn't prove it's the real app. Close it completely and open it again."
  : c==="not_configured" ? "Reading signs isn't set up on the server yet — type the aisle instead."
  : c==="quota" ? "The free reading allowance is used up for today. Type the aisle, or try tomorrow."
  : c==="busy" ? "The reader is busy. Try again in a minute."
  : (c==="bad_image" || c==="too_large") ? "Couldn't use that photo. Try again, closer up."
  : c==="vision_model" ? "Photo reading isn't set up on this account."
  : "Couldn't read that photo. Try again, or type it."; }
/* one photo, a sign or a side of a guide; resolves true when it was read and the next may follow */
function amReadSign(file, got, at){
  if(aisleToday()>=AISLE_DAY_CAP){ amRead={ err:tf("That's {n} photos today, the free limit on this phone. Type the rest, or carry on tomorrow.", { n:AISLE_DAY_CAP }) }; render(); return Promise.resolve(false); }
  const id=amOpen, step=(x)=>at ? tf("Photo {n} of {of}:", at)+" "+t(x) : x, bad=m=>{ if(amOpen===id){ amRead={ err:m, other:got.sides===1 }; render(); } return false; };
  amKeepText(); amRead={ busy:true, step:step("Preparing the photo…") }; render();
  const ctl=(typeof AbortController!=="undefined") ? new AbortController() : null;
  const timer=setTimeout(()=>{ if(ctl) ctl.abort(); }, 75000);
  return planShrinkImage(file, 2000, 0.8)   // a guide has about thirty lines a column, so it is sent larger than a sign was
    .then(img=>{ if(amOpen===id && amRead && amRead.busy){ amKeepText(); amRead.step=step("Reading it…"); render(); }
      return apiFetch("/api/aisle", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ image:img }), signal: ctl ? ctl.signal : undefined }); })
    .then(r=>r.json().catch(()=>({})).then(j=>({ ok:r.ok, j })))
    .then(({ok,j})=>{ if(ok) aisleCount();   // counted even if the sheet was closed while it read
      if(amOpen!==id) return false;
      if(!ok) return bad(amErr(j && j.code));
      amKeepText(); const rows=Array.isArray(j.guide) ? j.guide.filter(x=>Array.isArray(x) && typeof x[0]==="string" && x[0].trim()) : [];
      if(rows.length){ const r=guideJoin(amDraft!==null ? amDraft : amLines(id), rows); amDraft=r.text; _amGuide=true; got.sides++;
        got.lost=guideJoin(r.text, [...new Set(got.lost.concat(r.lost))].map(x=>[x, ""])).lost;
        amRead={ other:got.sides===1, ok:[tf("{n} products in {a} aisles.", { n:r.products, a:r.aisles }), got.lost.length ? tf("No number could be read for {x}: add it to its line.", { x:got.lost.slice(0, 6).join(", ").toLowerCase() }) : "",
          t(got.sides===1 && !(at && at.n<at.of) ? "Now the other side." : got.sides===1 ? "" : "Check the lines, then Save.")].filter(Boolean).join(" ") }; render(); return true; }
      const items=Array.isArray(j.items) ? j.items.filter(x=>typeof x==="string" && x.trim()) : [];
      if(!items.length) return bad("No aisle guide or sign in that photo. Try again, with it filling more of the picture.");
      const line=((j.aisle ? String(j.aisle)+" " : "") + items.map(x=>x.trim()).join(", ")).slice(0, 80), had=amDraft!==null ? amDraft : amLines(id);
      amDraft = (had.trim() ? had.replace(/\s+$/,"") + "\n" : "") + line;
      amRead={ ok:tf("Added “{x}”. Next sign?", { x:line }) }; render(); return true; })
    .catch(e=>bad(navigator.onLine===false ? "No connection. Try again when you're online, or type the aisle."
        : (e && e.name==="AbortError") ? "That took too long. Try again, closer up."
        : "Couldn't read that photo. Try again, or type it."))
    .finally(()=>clearTimeout(timer)); }
/* v2.17: the receipt is in your hand at the till, not at the bottom of Settings. After a shop is finished the Shop
   page asks for it for up to three hours ("Got the receipt?"). Off in Settings › Prices; never past the day's free
   receipts; gone once a receipt is read or "Not now" is tapped. The time is kept on the phone (ml_rcptnudge). */
const RCPT_NUDGE_MS = 3*60*60*1000;
function rcptAskOn(){ try{ return localStorage.getItem("ml_rcptask")!=="0"; }catch(e){ return true; } }
function rcptNudgeSet(){ try{ localStorage.setItem("ml_rcptnudge", String(Date.now())); }catch(e){} }
function rcptNudgeClear(){ try{ localStorage.removeItem("ml_rcptnudge"); }catch(e){} }
/* v2.31 (the household's item 6): "match what was in the cart, in the order it was checked, which should be the order on
   the bill". When a shop is finished, what was ticked is kept on this phone (ml_lastcart) in tick order for two days; a
   receipt read afterwards is paired with it line by line (js/till.js) — by name, then by order between the named ones. */
const LASTCART_MS = 2*24*60*60*1000;
function lastCartSet(checked){ try{ localStorage.setItem("ml_lastcart", JSON.stringify({ code:listCode, t:Date.now(),
  items:checked.slice().sort((a,b)=>(a.checkedAt||0)-(b.checkedAt||0)).map(i=>({ name:i.name, cat:i.cat, qty:i.qty||1, weight:i.weight||"", note:i.note||"" })) })); }catch(e){} }
/* the cart a receipt is matched against: what is ticked now, if anything is (a receipt read before finishing), else this
   list's last finished shop from the last two days */
function rcCart(){ const now=state.items.filter(i=>i.checked);
  if(now.length) return now.slice().sort((a,b)=>(a.checkedAt||0)-(b.checkedAt||0)).map(i=>({ name:i.name, cat:i.cat, qty:i.qty||1, weight:i.weight||"", note:i.note||"" }));   // v2.72: weight and note tell two beefs apart
  try{ const o=JSON.parse(localStorage.getItem("ml_lastcart")||"null");
    if(o && o.code===listCode && Date.now()-(+o.t||0) < LASTCART_MS && Array.isArray(o.items)) return o.items.filter(x=>x && x.name); }catch(e){}
  return []; }
function rcPair(){ if(!rcpt || !rcpt.lines) return; const cart=rcCart(); rcpt.cart=cart; if(!cart.length) return;
  /* v2.35: the read name or the printed line, word by word. v2.72: when the names agree, the cart item's note counts too —
     "TOPSIDE STEAK" goes to "Beef · Topside steak", not to whichever beef was ticked first */
  const r=reconcile(rcpt.lines, cart, (a, b, L, x)=>{ const base=Math.max(nameScore(a, b), nameScore(L && L.raw, b));
    return (base>0 && x && x.note) ? base + Math.max(nameScore(L && L.raw, x.note), nameScore(L && L.note, x.note)) : base; });
  rcpt.lines.forEach((L,i)=>{ L.read=L.name; L.readNote=L.note||""; L.cart=r.pair[i]; L.how=r.how[i]; if(L.cart!==null){ L.name=cart[L.cart].name; L.note=cart[L.cart].note||""; } }); }
/* v2.31 (the household's item 5): membership cards for the till — a name, the shop it is for, its number (drawn as a
   Code 128 barcode, js/till.js) and, if added, a photo of the card. On this phone only (ml_cards): never synced, never sent. */
var cardEdit = null, cardShow = null;   // the add/edit sheet / the card on screen { id, view }. var: render() reads them at boot
/* v3.16: the cards' photos live in IndexedDB, not in ml_cards — localStorage holds about 5 MB for the whole app and a few
   photos filled it ("This phone's storage is full"). In ml_cards such a card says photo:"idb"; the photo is in the store under
   the card's id, read once at start into _cardPh. A photo is written inline first and marked "idb" only once the store has it,
   so a failed write never loses it. No IndexedDB: everything stays inline, as before. var: cardsGet may run at boot. */
var _cardPh = new Map();        // card id → photo data URL, the photos kept in IndexedDB (read once at start)
var _cardPhReady = false;       // the photos have been read (or IndexedDB is not available)
var _cardPhOk = !!(typeof window !== "undefined" && window.indexedDB);   // false once the store failed to open
const CARD_DB = "ml-cards", CARD_STORE = "photos";
const CARD_COPY = "copy";   // v3.43: a second copy of ml_cards, brought back by itself if ml_cards goes missing
function cardDb(){ return new Promise((res, rej) => { let late = false; const to = setTimeout(() => { late = true; rej(new Error("timeout")); }, 4000);
    try{ const r = indexedDB.open(CARD_DB, 2);   // v3.43: version 2 adds the copy store
      r.onupgradeneeded = () => { const db = r.result; if(!db.objectStoreNames.contains(CARD_STORE)) db.createObjectStore(CARD_STORE); if(!db.objectStoreNames.contains(CARD_COPY)) db.createObjectStore(CARD_COPY); };
      r.onsuccess = () => { clearTimeout(to); if(late){ try{ r.result.close(); }catch(e){} return; } res(r.result); };
      r.onerror = () => { clearTimeout(to); rej(r.error); }; r.onblocked = () => { late = true; clearTimeout(to); rej(new Error("blocked")); };
    }catch(e){ clearTimeout(to); rej(e); } }); }
function cardDbDo(mode, fn, store){ store = store || CARD_STORE; return cardDb().then(db => new Promise((res, rej) => { try{ const tx = db.transaction(store, mode), st = tx.objectStore(store);
    const out = fn(st); tx.oncomplete = () => { db.close(); res(typeof out === "function" ? out() : (out && out.result !== undefined ? out.result : undefined)); };
    tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); }; }catch(e){ try{ db.close(); }catch(_){} rej(e); } })); }
function cardPhMark(id, photo){ try{ const a = JSON.parse(localStorage.getItem("ml_cards") || "[]"); if(!Array.isArray(a)) return;   // only that card, only if its inline photo is still this one
    const c = a.find(x => x && x.id === id); if(!c || c.photo !== photo) return; c.photo = "idb"; localStorage.setItem("ml_cards", JSON.stringify(a)); }catch(e){} }
function cardPhStore(id, photo){ return cardDbDo("readwrite", st => st.put(photo, id)).then(() => cardPhMark(id, photo)).catch(() => { console.log("[cards] photo store unavailable"); }); }
function cardCopyPut(json){ if(!_cardPhOk) return; cardDbDo("readwrite", st => st.put(String(json), "cards"), CARD_COPY).catch(() => {}); }   // v3.43: the copy of exactly what ml_cards holds
var _cardsBack = 0;   // v3.43: cards just brought back from the copy (for the message)
/* v3.43 (the household: cards lost): the copy is used only when ml_cards is EMPTY or missing — deleting every card on purpose
   goes through cardsPut, which writes an empty copy too, so they never come back. Runs before the photo read (it deletes
   photos whose card is not in ml_cards). */
function cardCopyCheck(){ return cardDbDo("readonly", st => { const g = st.get("cards"); return () => g.result; }, CARD_COPY).then(copy => {
    const cur = cardsParse(localStorage.getItem("ml_cards")), back = cardsParse(copy || "");
    if(!cur.length && back.length){ try{ localStorage.setItem("ml_cards", String(copy)); _cardsBack = back.length; }catch(e){} }
    else if(cur.length && !copy){ cardCopyPut(localStorage.getItem("ml_cards")); }   // the first copy, for cards added before v3.43
  }).catch(() => {}); }
function cardPhKept(id){ const c = cardsParse(localStorage.getItem("ml_cards")).find(x => x.id === id); return !!(c && c.photo); }   // v4.11: it has a photo, even if it can't be read just now
/* v4.11 (O: "I had taken pictures of all the cards … all the pictures are now gone"): the store failing to open once made every card look as if it had no photo; the next
   card added wrote that down, and the next start deleted the photos themselves. Now nothing is taken from a failure: the store is tried again (after a while, and when
   the app comes back to the front), and a photo still in the store whose card lost its mark is put back on the card. A photo is deleted only with its card, or by Remove. */
var _cardPhBusy = false, _cardPhTries = 0;
function cardPhotosLoad(){
  if(typeof window === "undefined" || !window.indexedDB){ _cardPhReady = true; return Promise.resolve(); }
  if(_cardPhBusy) return Promise.resolve(); _cardPhBusy = true;
  return cardCopyCheck().then(() => cardDbDo("readonly", st => { const k = st.getAllKeys(), v = st.getAll(); return () => ({ keys:k.result || [], vals:v.result || [] }); })).then(r => {
    r.keys.forEach((k, i) => { if(!_cardPh.has(k)) _cardPh.set(k, r.vals[i]); });
    _cardPhOk = true; _cardPhReady = true;
    const raw = localStorage.getItem("ml_cards"), cards = cardsParse(raw), byId = new Map(cards.map(c => [c.id, c])); let back = 0;
    for(const id of [..._cardPh.keys()]){ const c = byId.get(id);
      if(c && !c.photo && !c.nophoto){ c.photo = "idb"; back++; continue; }
      if(c ? c.nophoto && !c.photo : raw !== null){ _cardPh.delete(id); cardDbDo("readwrite", st => st.delete(id)).catch(() => {}); } }   // a card gone, or its photo removed, while a write was in flight or the store was closed
    if(back){ try{ localStorage.setItem("ml_cards", JSON.stringify(cards)); cardCopyPut(JSON.stringify(cards)); }catch(e){ back = 0; } }
    cards.forEach(c => { if(typeof c.photo === "string" && /^data:/.test(c.photo)){ _cardPh.set(c.id, c.photo); cardPhStore(c.id, c.photo); } });   // move the inline photos (inline until stored)
    if(cardEdit && cardEdit.id && !cardEdit.photo && !cardEdit.nophoto) cardEdit.photo = _cardPh.get(cardEdit.id) || "";   // its form was opened before the photos were read
    if((cards.some(c => c.photo === "idb") || back) && (cardShow || cardEdit || (optOpen && !typingNow()))) render();
    if(_cardsBack){ showToast(tf("{n} cards brought back from this phone's copy", { n:_cardsBack })); _cardsBack = 0; render(); }   // v3.43
    else if(back) showToast(back === 1 ? t("1 card photo brought back") : tf("{n} card photos brought back", { n:back }));
  }).catch(() => { _cardPhOk = false; _cardPhReady = true; console.log("[cards] photo store unavailable");
    const w = [4000, 20000, 90000][_cardPhTries++]; if(w) setTimeout(cardPhotosLoad, w); }).then(() => { _cardPhBusy = false; }); }
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible" && !_cardPhOk && _booted) cardPhotosLoad(); });
function cardFor(store){ if(store && noCardGet().includes(store.id)) return null;   /* v3.39: "No card at this shop" is obeyed — it only stopped the asking before */
  return cardForStore(cardsGet(), store, chainOfStore, sameShop); }   // v2.56 item 8 / v3.04: the logic is js/cards.js
var cardRead = null;   // v2.35 { busy, step } | { err } while a card's photo is read. var: render() reads it at boot
var stuckOpen = false;   // v2.32 the screen log sheet. var: render() reads it at boot
function stuckText(){ return "The + got stuck halfway up the page (" + APP_VERSION + ").\n" + stuckLog().slice(0,4).map(e=>JSON.stringify(e)).join("\n").slice(0,1700); }
function stuckHTML(){ const a=stuckLog();
  return `<div class="sheet-bg" id="stBg"><div class="sheet" id="stSheet" role="dialog" aria-labelledby="stTitle">
    <div class="disp" id="stTitle" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Screen log")}</div>
    <div class="hint" style="text-align:left;margin:0 0 10px">${t("Each time the “+” was found out of place and put back, with what happened just before. Kept on this phone; send it with a report so it can be fixed for good.")}</div>
    <div class="stlist">${a.length ? a.map(e=>`<div class="strow"><b>${esc(new Date(e.t).toLocaleString(dateLoc(),{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}))}</b> · ${esc(e.page||"")} · ${tf("{n}px too high", { n:e.gap })} · ${tf("via {x}", { x:esc(e.src||"") })}<div class="sttrail">${esc((e.trail||[]).join(" → "))}</div></div>`).join("") : `<div class="hint" style="text-align:left">${t("Nothing logged.")}</div>`}</div>
    <div class="ppedbtns"><button class="optaction" id="stClear">${t("Clear")}</button><button class="newlist" id="stSend">${t("Report it")}</button></div>
    <button class="optaction" id="stClose">${t("Close")}</button>
  </div></div>`; }
function wireStuck(){
  const o=app.querySelector("#optStuck"); if(o) o.onclick=()=>{ stuckOpen=true; render(); };
  if(!stuckOpen) return;
  const close=()=>{ stuckOpen=false; render(); };
  const c=app.querySelector("#stClose"); if(c) c.onclick=close;
  const bg=app.querySelector("#stBg"); if(bg) bg.onclick=e=>{ if(e.target===bg) close(); };
  const cl=app.querySelector("#stClear"); if(cl) cl.onclick=()=>{ try{ localStorage.removeItem("ml_stucklog"); }catch(e){} close(); };
  const sd=app.querySelector("#stSend"); if(sd) sd.onclick=()=>{ stuckOpen=false; rpt={ text:stuckText() }; render(); }; }
/* v2.32 (the household's item 13): the card is scanned before paying, so after Save to Regulars it sits at the top of the
   Shop page, above "Got the receipt?", for half an hour or until Done. At a shop with no card saved, the same place
   offers to add one (photo and number), or can be told not to ask again. Times and the "don't ask" are on this phone. */
var cardWrongOpen = false;   // v3.39: the card panel shows the "which card here?" chooser. var: render() reads it
var CARD_NUDGE_MS = 30*60*1000;   // var: the Shop page reads it, and the first render can come before this line runs
function cardNudgeSet(){ try{ localStorage.setItem("ml_cardnudge", String(Date.now())); }catch(e){} }
function cardAskOn(){ try{ return localStorage.getItem("ml_cardask")!=="0"; }catch(e){ return true; } }
/* v2.72: "No card at this shop" — the shops this phone has said have no card (ml_nocard, a JSON array of store ids, at
   most 200). Cards are on this phone, so this is too; it is in BOTH exclusion lists. Linking a card to a shop removes it. */
function noCardGet(){ try{ const a=JSON.parse(localStorage.getItem("ml_nocard")||"[]"); return Array.isArray(a) ? a.filter(x=>typeof x==="string") : []; }catch(e){ return []; } }
function cardHere(){ const st=activeStore(), real=!!(st && isRealStore(st.id));
  return { st, real, c:real ? cardFor(st) : null }; }   // v2.35 (item 6): only at a real shop, only that shop's card — never at home
function cardNudgeShown(){ let at=0; try{ at=+localStorage.getItem("ml_cardnudge")||0; }catch(e){} return at>0 && Date.now()-at < CARD_NUDGE_MS; }
/* v3.58: at a shop. Location found a real shop (auto-detect), or a real shop is picked by hand and the cart has something in
   it — a shop picked by hand and left picked at home does not fold the Regulars away until a trip starts. */
function atRealShop(done){ const s=activeStore(); if(!s || !s.id || !isRealStore(s.id)) return false;
  if(storeSel==="auto") return true; return done>0; }
var _regShopOpen = null;   // v3.58: the shop whose Regulars were opened with Show, for this visit (var: render reads it at boot)
function regShopFoldHTML(){ const n=state.buyAgain.length;
  return `<section class="plansec regfold"><button class="regfoldbtn" id="regShopShow" aria-expanded="false"><span>${t("Regulars")} · ${n}</span><span>${t("Show")} ▸</span></button></section>`; }
/* v3.58: everything for this shop is in the cart — say so, with the total and the two things to do next, in place of a blank list */
function finishedTripHTML(done, openHere){ if(!(done>0) || openHere>0) return "";
  const e=cartEstimate();
  return `<div class="tripdone" role="status">${BASKET_SVG}<p class="tripdone-t">${t("Everything's in the cart")}</p>
    <p class="tripdone-s">${tf("{n} in cart", { n:done })}${e.priced ? ` · ${tf("about {x}", { x:priceMoney(e.total) })}${e.priced<e.n?tf(" for {a} of {b}", { a:e.priced, b:e.n }):""}` : ""}</p>
    <button class="newlist" id="finDone">${t("Done")}</button><button class="optaction" id="finRcpt">${RECEIPT_SVG(16)} ${t("Read the receipt")}</button></div>`; }
function cardNudgeHTML(){
  if(!cardNudgeShown()) return "";
  const { st, real, c } = cardHere();
  /* v3.39 (the household: the wrong card showed at a market): "Wrong card?" turns the panel into a chooser — the right card for
     this shop (remembered, and only that card), no card here, or change the shop if the shop is the wrong one */
  if(cardWrongOpen && real){ const mine=cardsGet();
    return `<div class="installcard cardnudge" id="cardNudge" role="region" aria-label="${t("Membership card")}">
      <div class="ic-t">${CARD_SVG(18)} ${tf("Which card at {x}?", { x:esc(st.name) })}</div>
      <div class="ic-b">${t("Pick the right one — the app remembers it for this shop.")}</div>
      <div class="ic-btns" style="flex-wrap:wrap">${mine.map(k=>`<button class="catchip${c && c.id===k.id ? ' on' : ''}" data-card-use="${esc(k.id)}" aria-pressed="${!!(c && c.id===k.id)}">${esc(k.name)}</button>`).join("")}<button class="catchip" id="cardNudgeAdd" style="border-style:dashed">${t("＋ Add a card")}</button></div>
      <button class="cardnever" id="cardNudgeNone">${t("No card at this shop")}</button>
      <div class="ic-b" style="margin-top:10px">${tf("Not at {x}?", { x:esc(st.name) })}</div>
      <div class="ic-btns"><button class="newlist" id="cardWrongShop">${t("Change shop")}</button><button class="optaction" id="cardWrongBack">${t("Back")}</button></div></div>`; }
  if(c){ const bc=c.num ? code128SVG(c.num, 70) : "", br=cardBrand(c.name, cardChain(c));   // v2.37 (item 3): the same band
    return `<div class="installcard cardnudge" id="cardNudge" role="region" aria-label="${tf("{x} card", { x:esc(c.name) })}">
      <div class="ic-t">${CARD_SVG(18)} ${tf("{x} — scan before you pay", { x:esc(c.name) })}</div>
      <button class="cardface cardface-sm" id="cardNudgeBig" aria-label="${t("Show the card bigger")}"><div class="cardband" style="background:${br.bg};color:${br.fg}"><span class="cardband-n">${esc(c.name)}</span></div>${(!bc && c.photo) ? `<img src="${esc(c.photo)}" alt="${tf("Photo of the {x} card", { x:esc(c.name) })}" />` : `${bc}<div class="cardnum">${esc(cardNumFmt(c.num))}</div>`}</button>
      <div class="ic-btns"><button class="optaction" id="cardWrong">${t("Wrong card?")}</button><button class="optaction" id="cardNudgeDone">${t("Done")}</button></div></div>`; }
  if(!real || !cardAskOn() || noCardGet().includes(st.id)) return "";
  const mine=cardsGet();
  if(mine.length) return `<div class="installcard cardnudge" id="cardNudge" role="region" aria-label="${t("Membership card")}">
    <div class="ic-t">${CARD_SVG(18)} ${t("Use one of your cards here?")}</div>
    <div class="ic-btns" style="flex-wrap:wrap">${mine.map(c=>`<button class="catchip" data-card-use="${esc(c.id)}">${esc(c.name)}</button>`).join("")}</div>
    <div class="ic-btns"><button class="newlist" id="cardNudgeAdd">${t("Add a new card")}</button><button class="optaction" id="cardNudgeNo">${t("Not now")}</button></div>
    <button class="cardnever" id="cardNudgeNone">${t("No card at this shop")}</button></div>`;   // v2.56 item 8
  const k=chainOfStore(st.name), nm=k==="coles" ? t("Flybuys card") : k==="woolworths" ? t("Everyday Rewards card") : t("membership card");
  return `<div class="installcard cardnudge" id="cardNudge" role="region" aria-label="${t("Membership card")}">
    <div class="ic-t">${CARD_SVG(18)} ${tf("Got a {x}?", { x:esc(nm) })}</div>
    <div class="ic-b">${tf("Add it once — a photo and its number — and it shows here after every shop at {x}, ready to scan before you pay. It stays on this phone.", { x:esc(st.name) })}</div>
    <div class="ic-btns"><button class="newlist" id="cardNudgeAdd">${t("Add the card")}</button><button class="optaction" id="cardNudgeNo">${t("Not now")}</button></div>
    <button class="cardnever" id="cardNudgeNone">${t("No card at this shop")}</button>
    <button class="cardnever" id="cardNudgeNever">${t("Never ask, at any shop")}</button></div>`; }
/* v2.34 (the household's item 5): the "+" tile at the end of each category in Regulars. v2.37 (item 4): it opens the same
   add sheet as "+ Add items", and what is added there goes in this category and is kept as a Regular */
function wireBaNew(){
  app.querySelectorAll("[data-ba-new]").forEach(b=>b.onclick=()=>{ openAdd(); addFromCat=b.dataset.baNew;
    const m=document.getElementById("mainInput"); if(m){ m.placeholder=tf("Add to {x}…", { x:catLabel(CAT(addFromCat))||t("Regulars") }); } }); }
/* v2.34 (the household's item 6): Help › Location diagnostics — where the phone thinks it is, and for each shop whether it
   can be detected, which aisle order it walks (its own map, a built-in layout, or none yet) and how much of a route the
   AI has learned there. Read-only. */
var locDiagOpen = false;   // var: render() reads it at boot
/* v3.74: how far the phone is from a shop's pin: metres, then kilometres; "" when the phone's place is not known */
function awayFrom(co){ if(!co || !useLoc || !locState.checked || locState.err || !locState.here) return "";
  const m=distM(locState.here, co); return m<1000 ? tf("{n} m away", { n:Math.round(m) }) : tf("{n} km away", { n:(m/1000).toLocaleString(dateLoc(), { maximumFractionDigits: m<10000 ? 1 : 0 }) }); }
function locDiagHTML(){ const nm=id=>esc((storeById(id)||{}).name||id);
  const here = !useLoc ? t("Location is off — tap Auto-detect in Settings › Shopping › Your shops") : !locState.checked ? t("Not checked yet") : locState.err ? t("Location unavailable — permission or signal")
    : locState.nearId ? `${tf("At {x}", { x:nm(locState.nearId) })}${isFinite(locState.dist)?` · ${tf("{n} m from its pin", { n:Math.round(locState.dist) })}`:""}` : `${t("Not at a saved shop")}${isFinite(locState.dist)?` · ${tf("nearest is {n} m away", { n:Math.round(locState.dist) })}`:""}`;
  const mode = storeSel==="auto" ? t("Auto-detect") : tf("Chosen by hand: {x}", { x:nm(storeSel) });
  const shops=[...STORES.filter(s=>!storeOverride(s.id).hidden).map(s=>storeById(s.id)), ...(state.stores||[]).filter(s=>!storeOverride(s.id).hidden)].filter(Boolean);
  const rows=shops.map(s=>{ const co=storeCoord(s), m=(state.aislemap||{})[s.id], na=(m && Array.isArray(m.aisles)) ? m.aisles.length : 0, ai=Object.keys((aiItems||{})[s.id]||{}).length;
    const src = na ? `${t("Its own aisle map")} · ${na===1 ? t("1 aisle") : tf("{n} aisles", { n:na })}` : s.guide ? `${t("From the shop’s aisle guide")} · ${tf("{n} aisles", { n:s.guide.length })}` : s.market ? t("A market — fresh counters only") : s.aisles ? `${t("Built-in layout")}${s.naisles?` · ${tf("{n} aisles", { n:s.naisles })}`:""}` : t("No aisle order yet — sorted by category");
    return `<details class="pdrow"><summary><span class="pd-n">${esc(s.name)}</span><span class="pd-s">${co ? (awayFrom(co) || t("can be detected")) : t("no location pin")}</span></summary>
      <div class="ldrec">${src}</div>
      <div class="ldrec">${co ? tf("Pinned at {lat}, {lng} — detected within {r} m", { lat:(+co.lat).toFixed(4), lng:(+co.lng).toFixed(4), r:LOC_RADIUS_M }) : t("Pin it with “Set … location here” while you are at the shop.")}</div>
      <div class="ldrec">${t("AI route learned:")} ${ai ? (ai===1 ? t("1 item (AI diagnostics lists them)") : tf("{n} items (AI diagnostics lists them)", { n:ai })) : t("nothing yet")}</div>
      ${na ? `<ol class="ldlist">${m.aisles.map(a=>`<li>${a.n?`<b>${esc(a.n)}</b> `:""}${esc(a.t)}</li>`).join("")}</ol>` : ""}</details>`; }).join("");
  return `<div class="sheet-bg" id="ldBg"><div class="sheet" id="ldSheet" role="dialog" aria-labelledby="ldTitle">
    <div class="disp" id="ldTitle" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Location diagnostics")}</div>
    <div class="ldrec"><b>${t("Now:")}</b> ${here}</div><div class="ldrec"><b>${t("Shop:")}</b> ${mode}</div>
    <div class="pdlist" style="margin-top:8px">${rows || `<div class="hint" style="text-align:left">${t("No shops saved.")}</div>`}</div>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="optaction" id="ldClose" style="margin-top:0">${t("Close")}</button></div>
  </div></div>`; }
function wireLocDiag(){
  const o=app.querySelector("#optLocDiag"); if(o) o.onclick=()=>{ locDiagOpen=true; ensureLocCheck(); render(); };
  if(!locDiagOpen) return;
  const close=()=>{ locDiagOpen=false; render(); };
  const c=app.querySelector("#ldClose"); if(c) c.onclick=close;
  const bg=app.querySelector("#ldBg"); if(bg) bg.onclick=e=>{ if(e.target===bg) close(); }; }
function rcptNudgeOn(){ if(!rcptAskOn() || rcpt) return false;
  let at=0; try{ at=+localStorage.getItem("ml_rcptnudge")||0; }catch(e){}
  return at>0 && Date.now()-at < RCPT_NUDGE_MS; }   // v2.29: at the day's limit it still shows, and says so
/* v1.89: the same setting Settings has, offered where the button is. */
/* where the + sits, in its two kinds: the round one beside the bar (this phone's own side), or the wide one over the list (part of a look) */
function addPlaceHTML(place, side){ const bar=srchAlign()==="bar", seg=(l, b)=>`<div class="placelbl">${t(l)}</div><div class="seg segfull">${b}</div>`;
  return seg("Beside the bar", [["l","On the left"],["r","On the right"]].map(([k,l])=>`<button ${side}="${k}" class="${bar && addSide()===k?'on':''}">${t(l)}</button>`).join(""))
    + seg("Over the list", ["left","center","right"].map(k=>`<button ${place}="${k}" class="${srchAlign()===k?'on':''}">${t(SRCH_ALIGN[k])}</button>`).join("")); }
/* the round +'s colours, and the order of what it opens on each page (Advanced look › + button) */
function addColsHTML(){ return `<div class="addcols" role="group" aria-label="${t("Colours")}">${ADD_COLS.map(([k,l,n])=>`<button data-opt-addcol="${k}" class="${addCol()===k?'on':''}" aria-pressed="${addCol()===k}"><span class="fc-${k}">${Array.from({ length:n }, (_,i)=>`<i class="k${i}"></i>`).join("")}</span>${t(l)}</button>`).join("")}</div>`; }
function addOrdHTML(pg){ return `<div class="addord">${addOrder(pg).map((k,i)=>`<div><b>${i+1}</b><span>${addWord(k)}</span><button class="pbbtn" data-opt-addup="${pg}|${k}" aria-label="${esc(tf("Move {x} up", { x:addWord(k) }))}"${i?"":" disabled"}>${PB_UP_SVG}</button></div>`).join("")}</div>`; }
function pickAddSide(v){ setAddSide(v); if(srchAlign()!=="bar") setSrchAlign("bar"); else render(); }
function fabMoveSheet(){
  return `<div class="sheet-bg" id="fabMoveBg"><div class="sheet" id="fabMoveSheet">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:4px">${t("Where should + sit?")}</div>
    <p class="hint" style="text-align:left;margin:0 0 12px">${t("Also in Settings › Look › Advanced look › + button, with the colours and the order.")}</p>
    ${addPlaceHTML("data-fabalign", "data-fabside")}
  </div></div>`;
}
/* v3.59: the Recipes view's rows — wired apart from the page, because typing in the search redraws only the list */
function wirePlanRecipes(){ app.querySelectorAll("[data-predit]").forEach(b=>b.onclick=()=>editRecipe(b.dataset.predit)); }
function editRecipe(id){ const r=recipeById(id); if(!r) return;
    planAdd={ day:dayKey(weekStart(planWeek)), kind:"recipe", name:r.name, ing:(r.ing||[]).map(planIngNorm), rid:r.id, edit:true, step:"form", src:r.src||"", pic:r.pic||"", steps:Array.isArray(r.steps)?r.steps.slice():[], servings:+r.servings||0, q:"", imp:null, impVal:"", impBusy:false, impErr:"", slot:"", serves:0, course:r.course||"", ...(typeof r.cuisine==="string" ? { cuisine:r.cuisine } : {}) };
    planAdd.was=recipeDraft(planAdd); keepPart(render); }
/* v3.86 (O's ask): Share on a recipe opens the phone's share sheet with the recipe as words; a browser without one copies them */
function shareWords(title, text){ if(hasShare()){ share({ title, text }).catch(()=>{}); return; }
  if(hasClipboard()) copyText(text).then(()=>showToast("Recipe copied"), ()=>{}); }
/* v3.71: a recipe's ingredients go to the review sheet for the servings asked for, from a planned meal or straight from the recipe's page */
/* v4.07 (O: "Does it app add it twice when something has already been added?", then "Build both"): what is on the list already starts unticked in this
   review, marked "in list" with how much of it is there. The same thing by the rule the week's review merges by. `day` is the day the meal is planned on:
   what goes on the list is then remembered for that week, so the week's own Add to list doesn't bring it a second time */
function listHas(name){ const n=String(name||"").trim().toLowerCase(), L=state.items.filter(i=>i && !i.checked && i.name);
  const i = L.find(x=>String(x.name).trim().toLowerCase()===n) || L.find(x=>same.sameNames(name, x.name, sameAns)); return i ? { name:i.name, qty:+i.qty||1, weight:i.weight||"" } : null; }
/* a recipe's ingredients as the review's rows; `wk` is the week the meal is planned in, if it is */
function recipeRows(ing, wk){ return ing.map(planIngNorm).filter(x=>!planIsWater(x.name)).map(x=>{   // v3.66: a recipe lists its water; the shop doesn't
        const cat = ingCatId(x);   // as the recipe's own page groups it
        /* v1.94: the amount travels with the ingredient. It was hardcoded to one-of-each and no
           weight, so a recipe asking for 2lb of beef and 3 onions arrived as "beef" and "onion". */
        const row = markHave({ name:x.name, qty:x.qty, baseQty:x.qty, sub:"", category:cat, weight:x.weight, baseWeight:x.weight, sel:true, note:planIngNote(x, ing), ...(wk ? { mealWk:wk, planKey:x.name.toLowerCase() } : {}) }), on = listHas(x.name);
        if(on){ row.here = on; row.sel = false; } return row;
      }); }
function recipeToList(r, serves, day, asked){ if(!r || !(r.ing||[]).length) return false; if(!asked && getLists().length>1){ whichList(r.ing.length, r.name||"", ()=>recipeToList(r, serves, day, true)); return true; } const wk = day ? planWeekOf(day) : "";
    /* v1.85: a recipe is several things at once, and some of them are already in the cupboard — so it
       goes through the same review sheet Smart add uses, where each ingredient can be turned off before
       anything is written. A single planned food is one item and needs no ceremony. */
      smartItems = recipeRows(r.ing, wk);
      /* v2.01: the entry's servings travel with it — the rows hold the recipe as written and the
         factor is applied once, here, the same way the scaler applies it. */
      smartTitle = r.name || ""; smartServings = { src: r.servings||4, target: serves||r.servings||4 };
      applyServingsScale();
      smartOpen = true; smartLoading = false; smartError = ""; smartEdit = null; smartWOpen = null; smartCOpen = null;
      planPick = null; render(); return true; }
/* v4.11 (O, from the mock-up): sliding a meal or a recipe to Add to list does it at once, with Undo. What is on the list already, or was bought so lately that it is
   probably at home, stays off, as it starts unticked in the review; when that is everything, the review opens, so it can still be added. */
function slideList(ing, serves, name, src, day){ const wk = day ? planWeekOf(day) : "";
  smartItems = recipeRows(ing, wk); smartServings = { src:src||4, target:serves||src||4 }; smartTo = ""; applyServingsScale();
  const n = smartItems.filter(x=>x.sel!==false).length, off = smartItems.length-n;
  if(!n && off){ smartTitle = name; smartOpen = true; smartLoading = false; smartError = ""; smartEdit = null; smartWOpen = null; smartCOpen = null; render(); return; }
  const sized = serves && src && serves!==src ? tf(", for {n}", { n:serves }) : "";   // v4.14
  const prev = snapState(); smartPutRows(smartItems); planNoteSent(smartItems); smartItems = []; smartServings = null; smartTitle = ""; save();
  showUndo(prev, off ? tf("{n} added, {m} left off as you have them", { n, m:off }) + sized : (n===1 ? t("1 item added to the list") : tf("{n} items added to the list", { n })) + sized); }
/* recipes and dinners still kept with another list: asked about once each (js/home.js) */
function homeCardHTML(){ if(planForDay) return ""; const x=homeLeft()[0]; if(!x) return "";
  return `<div class="installcard" id="homeCard" role="note"><div class="ic-t">${x.n===1 ? tf("1 recipe is with {x}", { x:esc(x.name||"") }) : tf("{n} recipes are with {x}", { n:x.n, x:esc(x.name||"") })}</div><div class="ic-b">${t("There’s one week and one set of recipes for your home now. Bring these in too, with the dinners on days that are still free?")}</div><div class="ic-btns"><button class="newlist" data-homebring="${esc(x.code)}">${t("Bring them in")}</button><button class="optaction" data-homeno="${esc(x.code)}">${t("No, leave them there")}</button></div></div>`; }
function homeRowHTML(){ const L=getLists(); if(L.length<2) return ""; const h=homeCode();
  return `<div class="optrow optrow-wide optnl"><span class="optlabel">${t("Home list")}</span><div class="optwide"><div class="storegrid">${L.map(l=>`<button data-home="${esc(l.code)}" class="storechip ${l.code===h?'on':''}" aria-pressed="${l.code===h}">${esc(l.name||"Groceries")}</button>`).join("")}</div></div></div><div class="opthint">${t("The week and the recipes are kept with this list, and shared with the people on it. They’re the same whichever list you have open.")}</div>`; }
function wireHome(){ app.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{ homeSet(b.dataset.home); render(); }); app.querySelectorAll("[data-homeno]").forEach(b=>b.onclick=()=>{ homeBring(b.dataset.homeno, true); render(); });
  app.querySelectorAll("[data-homebring]").forEach(b=>b.onclick=()=>{ const prev=snapState(), n=homeBring(b.dataset.homebring); showUndo(prev, n===1 ? t("1 recipe brought in") : tf("{n} recipes brought in", { n })); }); }
const changeOver = () => changeNow()==="occ" ? changeHTML() : "";   // over the occasion's page, on whichever tab that is
/* ── v4.11: sharing one thing, and what a link from someone brings (js/sharing.js, js/occasion.js) ── */
var givenRec = null;   // a shared recipe being looked at. var: render() reads it at boot
const EDIT_SVG_18 = ICO('<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/>', 20);
function occDrawing(n, c, dish){ return dish ? recipeDrawing(n, []) : (()=>{ const k=drawKey(n); return k ? illSVG(k) : itemEmoji(n, c||guessCat(n)||"others")||""; })(); }
function occRecipes(){ return planSaved().map(r=>({ key:"mine|"+r.id, n:r.name||"", pic:picOf("mine", r) })).concat((LIB||[]).filter(L=>!libHeld(L)).map(L=>({ key:"lib|"+L.id, n:L.name, pic:picOf("lib", L) }))); }
function occRecipe(key){ const i=key.indexOf("|"), kind=key.slice(0,i), r=kind==="lib" ? libById(key.slice(i+1)) : recipeById(key.slice(i+1)); return r ? { r, pic:picOf(kind, r) } : null; }
function occToList(ing, name, done){ whichList(ing.length, name, ()=>{ slideList(ing, 0, name, 0, ""); done(); if(!smartOpen) render(); }); }
async function homePeople(){ const c=homeCode(), a=c===listCode && accessInfo ? accessInfo : await read(ref("access", c)), out={}; Object.keys((a && a.acl)||{}).forEach(u=>{ if(a.acl[u]===true) out[u]=(a.names||{})[u]||""; }); return out; }
function addGuestItem(n, by){ const cat=guessCat(n)||"others"; const r=putItem({ name:cap(n), cat }); if(r && r.added) r.item.by=by; }
function shareRecipe(r, kind){ const L=kind==="lib" ? r : null, m=Math.round(+(r.minutes||0)), pic=picOf(kind==="lib" ? "lib" : "mine", r); shareOne({ k:"recipe", key:"recipe|"+r.id, n:cap(r.name||""), sub:[r.cuisine ? t(r.cuisine) : "", m ? planMins(m) : "", tf("serves {n}", { n:r.servings||4 })].filter(Boolean).join(" · "), pic:mealPic(L ? Object.assign({}, r, { lib:r.id }) : r), json:()=>JSON.stringify(giveRecipe(r, pic)) }); }
/* the week, with the recipes its days hold: each once */
function weekShare(){ const P=planData().days, ks=planWeekKeys(planWeek).filter(k=>(P[k]||[]).length), rec={}, n=ks.reduce((a,k)=>a+P[k].length, 0); if(!n) return;
  const day=ks.map(k=>({ d:k, m:P[k].map(e=>{ const r=e.kind==="recipe" ? recipeById(e.rid) : null; if(r) rec[r.id]=r; return { n:cap((r && r.name)||e.name||""), s:e.slot||"", f:e.serves||0, r:r ? r.id : "" }; }) }));
  shareOne({ k:"week", key:"week|"+dayKey(weekStart(planWeek)), n:tf("Week of {x}", { x:weekStart(planWeek).toLocaleDateString(dateLoc(), { day:"numeric", month:"short" }) }), sub:n===1 ? t("1 meal") : tf("{n} meals", { n }), day:dayKey(weekStart(planWeek)), pic:`<span class="shi">${CAL_NAV_SVG}</span>`,
    json:()=>{ const o={ days:day, rec:Object.fromEntries(Object.values(rec).map(r=>[r.id, giveRecipe(r, picOf("mine", r))])) }; let s=JSON.stringify(o); while(s.length>780000){ const b=Object.values(o.rec).filter(r=>/^data:/.test(r.p||"")).sort((x,y)=>y.p.length-x.p.length)[0]; if(!b) break; delete b.p; s=JSON.stringify(o); } return s; } }); }
/* the household: one invitation for the home list and the others, so the week, the recipes and every list are shared */
function inviteHome(){ shareOpen(homeCode(), true); }
function givenHTML(){ if(!givenRec) return ""; const r=givenRec; return `<div class="sheet-bg rpbg" id="gvBg"><div class="sheet rpage" id="gvSheet" role="dialog" aria-modal="true" aria-label="${esc(r.name)}"><header class="octop"><button class="rwback" id="gvBack" aria-label="${t("Back")}">${BACK_SVG}</button><h2 class="disp">${esc(r.name)}</h2></header><div class="ocin gvin">${/^(data:image\/|\/?img\/)/.test(r.pic||"") ? `<img class="gvpic" src="${esc(r.pic)}" alt="">` : ""}${r.desc ? `<p>${esc(r.desc)}</p>` : ""}<div class="ochd">${t("Ingredients")} <em>${tf("serves {n}", { n:r.servings })}</em></div><ul class="gving">${r.ing.map(i=>`<li><span>${esc(cap(i.name))}</span><em>${esc(i.weight || (i.qty>1 ? "×"+i.qty : ""))}</em></li>`).join("")}</ul>${r.steps.length ? `<div class="ochd">${t("Method")}</div><ol class="gvst">${r.steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>` : ""}<button class="newlist" id="gvSave">${t("Save to your recipes")}</button></div></div></div>`; }
function wireGiven(){ const b=app.querySelector("#gvBack"), s=app.querySelector("#gvSave"); if(b) b.onclick=()=>{ givenRec=null; render(); }; if(s) s.onclick=()=>{ const prev=snapState(), r=givenRec; givenRec=null; keepGiven([r]); showUndo(prev, t("Saved to Your recipes")); }; }
/* a link from someone: from their page (/?keep=…), or pasted into Join with a link. Kept until this phone has a name and a list */
function shareArrive(id){ try{ localStorage.setItem("ml_keep", id); }catch(e){} keepSoon(0); }
let _keepT=0;
function keepSoon(n){ clearTimeout(_keepT); let id=""; try{ id=localStorage.getItem("ml_keep")||""; }catch(e){} if(!id) return; if(!me || _hold || _invite || !storeReady() || !myUid()){ if(n<200) _keepT=setTimeout(()=>keepSoon(n+1), 600); return; }
  try{ localStorage.removeItem("ml_keep"); }catch(e){}
  ideasGet().catch(()=>{}).then(()=>shareTake(id)).then(d=>{ const j=d.j, by=d.by||t("Someone"); if(d.k==="occ"){ optOpen=false; occJoin(id, d); return; } const prev=snapState();
    if(d.k==="recipe"){ keepGiven([takeRecipe(j)]); optOpen=false; view="plan"; planView="recipes"; showUndo(prev, tf("Saved: {x}", { x:d.n })); return; }
    if(d.k==="week"){ const rec=j.rec||{}, ids=Object.keys(rec), got=keepGiven(ids.map(k=>takeRecipe(rec[k]))), P=planData(), wk=planWeekKeys(0); P.days=Object.assign({}, P.days); let n=0; (j.days||[]).forEach(x=>{ const i=(new Date(x.d+"T00:00:00").getDay()+6)%7, k=x.d>=wk[0] ? x.d : wk[i]; if((P.days[k]||[]).length) return; P.days[k]=(x.m||[]).map(m=>{ n++; const r=ids.indexOf(m.r); return r>=0 ? { id:uid(), kind:"recipe", rid:got[r], name:m.n, slot:m.s||"dinner", ...(m.f ? { serves:m.f } : {}) } : { id:uid(), kind:"food", name:m.n, slot:m.s||"dinner" }; }); }); writePlan(P); optOpen=false; view="plan"; planView="week"; showUndo(prev, tf("{n} meals from {x} are in your week", { n, x:by })); return; }
    if(d.k==="list"){ const code=newListCode(); rememberList(code, d.n||"Groceries"); switchList(code); (j.items||[]).filter(i=>!i.x).forEach(i=>putItem({ name:String(i.n||""), qty:+i.q||1, cat:i.c && catList().some(c=>c.id===i.c) ? i.c : guessCat(i.n)||"others", weight:i.w||"", note:i.o||"" }, { fresh:true, quiet:true, catFixed:true })); view="detail"; shopMode=true; optOpen=false; save(); render(); showToast(tf("Kept as a list of your own: {x}", { x:d.n })); } })
  .catch(e=>{ if(/gone|permission/i.test(String(e && (e.code||e.message)))) showToast("That link was turned off, or it has ended"); else { try{ localStorage.setItem("ml_keep", id); }catch(x){} showToast("No answer from the database — check the signal and try again."); } }); }
/* v4.11: with one week for every list, Add to list asks which one, the last used on top. The list picked is the one Shop then has open. A slide asks nothing: it goes to the
   last used, and its message has Change */
var listAsk = null;   // { n, sub, fn }. var: render() reads it at boot
function whichList(n, sub, fn){ if(getLists().length<2){ fn(); return; } listAsk={ n, sub, fn }; render(); }
function listAskHTML(){ if(!listAsk) return ""; const L=getLists(), l=[...L.filter(x=>x.code===listCode), ...L.filter(x=>x.code!==listCode)], left=c=>{ const s=c===listCode ? state : listHeld(c); return ((s && s.items)||[]).filter(i=>!i.checked).length; };
  return `<div class="sheet-bg" id="laBg"><div class="sheet" id="laSheet" role="dialog" aria-labelledby="laTitle"><div class="disp" id="laTitle" style="font-weight:800;font-size:17px;margin-bottom:4px">${listAsk.n===1 ? t("Add 1 item to which list?") : tf("Add {n} items to which list?", { n:listAsk.n })}</div>${listAsk.sub ? `<div class="hint" style="text-align:left;margin:0 0 10px">${esc(listAsk.sub)}</div>` : ""}
    <div class="sprows">${l.map((x,i)=>`<button class="sprow1" data-lapick="${esc(x.code)}"><span>${esc(x.code===listCode && state.name || x.name || "Groceries")}</span><small>${tf("{n} to buy", { n:left(x.code) })}${i ? "" : " · "+t("last used")}</small></button>`).join("")}</div>
    <button class="optaction" id="laClose" style="margin-top:12px">${t("Cancel")}</button></div></div>`; }
function wireListAsk(){ if(!listAsk) return; const bg=app.querySelector("#laBg"), shut=()=>{ listAsk=null; render(); }; if(!bg) return; bg.onclick=e=>{ if(e.target===bg) shut(); }; app.querySelector("#laClose").onclick=shut;
  app.querySelectorAll("[data-lapick]").forEach(b=>b.onclick=()=>{ const c=b.dataset.lapick, f=listAsk.fn; listAsk=null; if(c!==listCode) switchList(c); f(); }); }
/* the second button of a slide's message */
function slideChange(again, n, sub){ if(getLists().length<2 || !toastAction) return; const undo=undoLog[undoLog.length-1]; toastAction.more={ label:"Change", fn:()=>{ toast=null; toastAction=null; clearTimeout(_toastT); if(undo) undoApply(undo); toast=null; whichList(n, sub, again); } }; render(); }
function slideDo(act, key, ask){ if(key.startsWith("occ|")){ occSlide(act, key.slice(4)); return; } const [a, b] = key.split("|"), wk = /^\d{4}-/.test(a);
  if(wk){ const e = planEntries(a).find(x=>x.id===b); if(!e) return; const r = e.kind==="recipe" ? recipeById(e.rid) : null, nm = cap((r && r.name) || e.name || "");
    if(act==="rm"){ const prev = snapState(); planRemoveEntry(a, b); showUndo(prev, tf("{x} removed", { x:nm })); return; }
    if(r && !(r.ing||[]).length && e.kind==="recipe"){ planPick = { day:a, id:b }; render(); return; }   // no ingredients written: its page says so
    const put=()=>slideList(r ? r.ing : [{ name:e.name, cat:e.cat||"" }], r ? e.serves : 0, nm, r ? r.servings : 0, a), n=r ? r.ing.length : 1; if(ask) whichList(n, nm, put); else { put(); slideChange(put, n, nm); } return; }
  if(act==="add"){ const r = a==="lib" ? libById(b) : recipeById(b); if(!r) return; if(!(r.ing||[]).length){ showToast("No ingredients saved."); return; } const put=()=>slideList(r.ing, cookFor(), r.name||"", r.servings||4, ""); if(ask) whichList(r.ing.length, r.name||"", put); else { put(); slideChange(put, r.ing.length, r.name||""); } return; }
  recipesSlide(act, a, b); }
function slideMove(from, id, to){ const e = planEntries(from).find(x=>x.id===id); if(!e){ render(); return; } const r = e.kind==="recipe" ? recipeById(e.rid) : null, nm = cap((r && r.name) || e.name || "");
  render(); planOnce(to, { rid:e.rid, name:nm }, ()=>{ const prev = snapState(); if(!planMoveEntry(from, id, to)) return;
    showUndo(prev, tf("{x} moved to {d}", { x:nm, d:new Date(to+"T00:00:00").toLocaleDateString(dateLoc(), { weekday:"long" }) })); }); }
function wirePlanTab(){ wireSiri(); wireVoice();   // v2.62: the Siri / no-list sheets render here too
  const ub=app.querySelector("#undoBtn"); if(ub) ub.onclick=()=>{ if(toastAction) toastAction.fn(); }; { const um=app.querySelector("#undoMore"); if(um) um.onclick=()=>{ if(toastAction && toastAction.more) toastAction.more.fn(); }; }   // v3.53: the Plan page draws the Undo message too, and its button was never wired

  const lsw=app.querySelector("#listSwitch"); if(lsw) lsw.onclick=()=>{ listsOpen=true; render(); };
  const pv=app.querySelector("#pwPrev"); if(pv) pv.onclick=()=>{ planWeek--; render(); };
  const nx=app.querySelector("#pwNext"); if(nx) nx.onclick=()=>{ planWeek++; render(); };
  const nw=app.querySelector("#pwNow");  if(nw) nw.onclick=()=>{ planWeek=0; render(); };
  const tl=app.querySelector("#pwToList"); if(tl) tl.onclick=()=>whichList(weekNew(planWeekStatus(planWeek)), weekLabel(planWeek), planWeekToList);
  const pwBg=app.querySelector("#pwBg"); if(pwBg) pwBg.onclick=e=>{ if(e.target===pwBg){ planWeekOpen=false; render(); } };
  /* v3.54: no prompt() or confirm() in the week sheet (English-only pop-ups that block the page). Save asks for the name
     inside the sheet; Clear, Apply and Delete act at once and offer Undo (the whole plan is one field, so Undo puts it
     back exactly, unless it changed since). */
  const pwS=app.querySelector("#pwSave"); if(pwS) pwS.onclick=weekSaveOpen;
  const pwN=app.querySelector("#pwName");
  const pwNameSave=()=>{ const f=app.querySelector("#pwName"); const nm=String((f&&f.value)||"").trim();
    if(!nm){ if(f) f.focus(); return; }
    planSaveWeek(planWeek, nm); planWeekOpen=false; render(); showToast("Week saved. Find it under Copy a week"); };
  if(pwN) pwN.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); pwNameSave(); } };
  const pwNG=app.querySelector("#pwNameGo"); if(pwNG){ pwNG.onpointerdown=e=>e.preventDefault(); pwNG.onclick=pwNameSave; }
  const pwC=app.querySelector("#pwClear"); if(pwC) pwC.onclick=weekClear;
  { const x=app.querySelector("#ruCancel"); if(x) x.onclick=()=>{ planWeekOpen=false; render(); }; }
  /* v4.11: one tap copies the week before into an empty one; Copy a week, in the +, any other */
  const copied=f=>{ const prev=snapState(), n=f(); if(!n){ showToast("Those days are already planned"); return; }
    planWeekOpen=false; showUndo(prev, n===1 ? t("1 meal copied") : tf("{n} meals copied", { n })); };
  { const x=app.querySelector("#wkCopy"); if(x) x.onclick=()=>copied(()=>planCopyWeek(planWeek-1, planWeek)); }
  { const x=app.querySelector("#wkFill"); if(x) x.onclick=fillOpen; }
  { const x=app.querySelector("#wkReuse"); if(x) x.onclick=()=>{ planWeekOpen="reuse"; render(); }; }
  { const x=app.querySelector("#wkNow"); if(x) x.onclick=()=>{ planWeek=0; render(); }; }
  app.querySelectorAll("[data-pwcopy]").forEach(b=>b.onclick=()=>copied(()=>planCopyWeek(+b.dataset.pwcopy, planWeek)));
  const ppf=app.querySelector("#pdPast"); if(ppf) ppf.onclick=()=>{ planPastOpen=!planPastOpen; render(); };
  app.querySelectorAll("[data-pwapply]").forEach(b=>b.onclick=()=>{
    const pl=planData().saved.find(x=>x.id===b.dataset.pwapply); if(!pl) return;
    copied(()=>planApplySaved(pl.id, planWeek)); });
  app.querySelectorAll("[data-pwdel]").forEach(b=>b.onclick=()=>{
    const pl=planData().saved.find(x=>x.id===b.dataset.pwdel); if(!pl) return;
    const prev=snapState(); planDeleteSaved(pl.id); planWeekOpen=false;
    showUndo(prev, tf("Deleted {x}", { x:pl.name || t("Plan") })); });
  /* v3.54: a day's + opens the add sheet itself, on the recipe step (Recipe / Just a food are chosen inside it). */
  /* v3.63 (O's ask): it now opens the Recipes view to pick for that day (Add recipe and Just a food at its top). */
  app.querySelectorAll("[data-pd]").forEach(b=>b.onclick=()=>planPickFor(b.dataset.pd));
  /* v3.59: the "+ Dinner" gap opens the same sheet (a new meal starts as Dinner when slots are on) */
  app.querySelectorAll("[data-pdg]").forEach(b=>b.onclick=()=>planPickFor(b.dataset.pdg));   // v3.63: the same pick (a planned recipe starts as Dinner)
  /* v3.59: Week | Recipes */
  { const w=app.querySelector("#pvWeek"), r=app.querySelector("#pvRecipes"); if(w) w.onclick=()=>goTab("week"); if(r) r.onclick=()=>goTab("recipes"); }
  wirePlanRecipes(); wireRecipes(); wireTwice();
  wireFill();   // v3.67: Fill my week
  wireLinkAsk();   // v3.65: a recipe link's open in the app | Safari choice
  /* v3.63: picking for a day, Add recipe and Just a food open the add sheet on that day and go back to the week behind it */
  const prN=app.querySelector("#prNew"); if(prN) prN.onclick=()=>{ const day = planForDay || (planWeek===0 ? dayKey(new Date()) : dayKey(weekStart(planWeek)));
    const pick = planForDay; if(pick) planPickDone(); planAdd=newPlanAdd(day, "recipe"); planAdd.pick=pick; render(); };
  const pap=app.querySelector("#planAddFab"); if(pap) wirePlanPlus(pap);
  const prF=app.querySelector("#prFood"); if(prF) prF.onclick=()=>{ const day=planForDay, seq=planSeq, sw=planSwap; if(!day) return; planPickDone(); planAdd=newPlanAdd(day, "food"); planAdd.seq=seq; planAdd.swap=sw; render(); };
  /* v2.07: one tap opens the entry. The v1.84 press-and-hold that opened a recipe for editing is gone,
     at the household's request: the tap sheet now shows the course, where the recipe came from and its
     ingredients, and edits them in place. */
  app.querySelectorAll("[data-pchip]").forEach(b=>{ const [day,id]=b.dataset.pchip.split("|");
    b.oncontextmenu=e=>e.preventDefault();
    b.onclick=()=>{ planPick={day,id}; render(); };
  });
  app.querySelectorAll("[data-pfor]").forEach(b=>b.onclick=()=>openMeal(...b.dataset.pfor.split("|")));

  /* v3.54: Recipe / Just a food inside the add sheet (they were the + menu's two buttons, same ids). */
  const pmR=app.querySelector("#pmRecipe"); if(pmR) pmR.onclick=()=>{ if(!planAdd) return; planAdd=newPlanAdd(planAdd.day, "recipe"); render(); };
  const pmF=app.querySelector("#pmFood");   if(pmF) pmF.onclick=()=>{ if(!planAdd) return; planAdd=newPlanAdd(planAdd.day, "food"); render(); };

  const paBg=app.querySelector("#paBg"); if(paBg) paBg.onclick=e=>{ if(e.target===paBg){ planAdd=null; render(); } };
  app.querySelectorAll("[data-paslot]").forEach(b=>b.onclick=()=>{ if(!planAdd) return; const k=b.dataset.paslot;
    planAdd.slot = (planAdd.slot===k) ? "" : k; render(); });
  app.querySelectorAll("[data-pacourse]").forEach(b=>b.onclick=()=>{ if(!planAdd) return;
    planAdd.course=b.dataset.pacourse; render(); });   // v2.05: a recipe always has a course — no toggle-off
  app.querySelectorAll("[data-paserv]").forEach(b=>b.onclick=()=>{ if(!planAdd) return;
    const cur=addServes(planAdd);
    planAdd.serves=Math.max(1, Math.min(99, cur+(+b.dataset.paserv))); render(); });
  const paN=app.querySelector("#paName");
  /* v2.03: only food focuses its name — a recipe sheet raised the keyboard over everything on open. */
  if(paN){ if(planAdd.kind==="food" && !planAdd.edit && !planAdd.name) paN.focus();
    /* v1.45: a render tears a focused field out of the document and drops the keyboard, so typing only
       updates the draft and refreshes the ONE block that depends on it — never the page. */
    paN.oninput=()=>{ planAdd.name=paN.value; if(planAdd.kind!=="recipe") refreshPlanDyn(); };
    paN.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); if(planAdd.edit) paN.blur(); else planCommitAdd(); } }; }   // v3.70: on a recipe's page the name is one field of several
  const paI=app.querySelector("#paIngIn");
  /* v1.94: one path for Enter and for the Add button, so the button is not a second, subtly
     different way of doing the same thing. A render would take the focused field with it, so this
     refreshes the one block that changed. */
  const paIngCommit=()=>{ if(!planAdd || !paI) return;
    const ing=planIngFromText(paI.value); if(!ing) return;
    planAdd.ing.push(ing); planAdd.q=""; paI.value=""; refreshPlanDyn(); paI.focus(); };
  if(paI){ paI.oninput=()=>{ planAdd.q=paI.value; refreshPlanDyn(); };
    paI.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); paIngCommit(); } }; }
  const paIA=app.querySelector("#paIngAdd");
  if(paIA){ paIA.onpointerdown=e=>e.preventDefault(); paIA.onclick=paIngCommit; }
  const paG=app.querySelector("#paGo"); if(paG){ paG.onpointerdown=e=>e.preventDefault(); paG.onclick=()=>{ if(planAdd && planAdd.edit) keepPart(()=>planCommitAdd()); else planCommitAdd(); }; }
  /* where Plan has no round + (it is the wide one over Shop's list), Add recipe opens the same three as a list */
  app.querySelectorAll("[data-pimp]").forEach(b=>b.onclick=()=>{ if(!planAdd || planAdd.impBusy) return; planForDay=planAdd.pick||planForDay; planAdd=null; planView="recipes"; const k=b.dataset.pimp; if(k!=="type") render(); planWay(k); });
  /* v3.61: after a link could not be read — paste its text instead, or use a TikTok's short caption as a dish idea */
  const paIP=app.querySelector("#paImpPaste"); if(paIP) paIP.onclick=planImpPaste;
  const paID=app.querySelector("#paImpDish"); if(paID) paID.onclick=planImpDish;
  const paIK=app.querySelector("#paImpKeep"); if(paIK) paIK.onclick=planImpKeep;   // v3.62
  const paIV=app.querySelector("#paImpVal");
  if(paIV){ paIV.focus();
    /* v1.45 again: typing must not re-render, or the field is torn out and the keyboard goes with it. */
    paIV.oninput=()=>{ planAdd.impVal=paIV.value; };
    paIV.onkeydown=e=>{ if(e.key==="Enter" && planAdd.imp==="link"){ e.preventDefault(); planImpGo(); } }; }
  const paIG=app.querySelector("#paImpGo"); if(paIG){ paIG.onpointerdown=e=>e.preventDefault();
    paIG.onclick=planImpGo; }
  /* v1.99: TikTok drops the query when a tiktok.com/search link hands off to the installed app —
     it opens its search screen with an empty box, so the dish has to be typed again. No URL shape
     survives that handoff reliably, and a custom app scheme fails with nothing to fall back to when
     the app is absent. Copying is the move that works either way: the link still opens TikTok, and
     the dish is already on the clipboard for one paste. Only on the SEARCH links — a real video has
     nothing to paste. */
  app.querySelectorAll("[data-tkq]").forEach(a=>a.addEventListener("click", ()=>{
    const q=a.dataset.tkq||""; if(!q) return;
    const said=()=>showToast(tf("Copied “{x}” — paste it into TikTok's search", { x:q }));
    try{
      if(hasClipboard()){ copyText(q).then(said, ()=>{}); return; }
      const t=document.createElement("textarea"); t.value=q;
      t.setAttribute("readonly",""); t.style.position="fixed"; t.style.opacity="0";
      document.body.appendChild(t); t.select();
      const okc=document.execCommand("copy"); document.body.removeChild(t);
      if(okc) said();
    }catch(e){}   // the link still opens; a failed copy just means typing it, as before
  }));
  const paBk=app.querySelector("#paBack"); if(paBk) paBk.onclick=()=>{ if(!planAdd) return;
    if(planAdd.web || planAdd.many){ planAdd=null; render(); return; }   // v3.70: opened from the web search, Back is the results; v4.05: or the list of photos
    if(planAdd.fan){ planFanBack(); return; }
    const slot=planAdd.slot; planAdd=newPlanAdd(planAdd.day, "recipe"); planAdd.slot=slot; render(); };   // v3.66: back to the ways in with a clean sheet, or a second recipe read in would pile onto the first
  const paBC=app.querySelector("#paBackChoose"); if(paBC) paBC.onclick=()=>{ if(!planAdd) return; if(planAdd.fan){ planFanBack(); return; } if(planAdd.web){ planAdd=null; render(); return; } planAdd.imp=null; planAdd.impErr=""; planAdd.impFail=null; render(); };
  app.querySelectorAll("[data-precdel]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
    b.onclick=()=>{ const id=b.dataset.precdel; const r=recipeById(id); if(!r) return;
      if(!confirm(tf("Delete the recipe “{x}”?\n\nDays it is already on keep it.", { x:r.name }))) return;
      planDeleteRecipe(id); planAdd=null; planPick=null; render(); }; });   // v3.66: from Edit recipe, which it closes
  wirePlanDyn();

  const ppBg=app.querySelector("#ppBg"); if(ppBg) ppBg.onclick=e=>{ if(e.target===ppBg){ planPick=null; render(); } };
  wireChange();   // after the line above: a planned meal's sheet has the same id
  /* v3.59: Method and Ingredients are tabs of the meal sheet; Move or copy opens the days */
  /* v3.63: the meal's recipe gets its picture in the background if it has a link but none */
  if(planPick){ const pe=planEntries(planPick.day).find(x=>x.id===planPick.id); if(pe && pe.rid) setTimeout(()=>planPicBackfill([pe.rid]), 0); }
  /* v2.07: the recipe sheet — course and ingredient order. (v2.08: no editing here; see [data-precipe].) */
  const ppRecipe=planPickRecipe;
  app.querySelectorAll("[data-ppingsort]").forEach(b=>b.onclick=()=>{ setIngSort(b.dataset.ppingsort); render(); });
  app.querySelectorAll("[data-ppslot]").forEach(b=>b.onclick=()=>{ if(!planPick) return;
    const e=planEntries(planPick.day).find(x=>x.id===planPick.id); if(!e) return; const k=b.dataset.ppslot;
    planUpdateEntry(planPick.day, planPick.id, { slot: e.slot===k ? "" : k }); planPick.set=""; render(); });
  const ppL=app.querySelector(".rpage #ppList"); if(ppL) ppL.onclick=()=>{
    const es=planEntries(planPick.day), e=es.find(x=>x.id===planPick.id);
    if(!e){ planPick=null; render(); return; }
    const r = e.kind==="recipe" ? recipeById(e.rid) : null;
    if(r && recipeToList(r, e.serves, planPick.day)){ return; }
    addEntries(e.name, e.cat || null); save();
    planPick=null; render(); showToast("Added to the list"); };

  const cn=app.querySelector("#cartNavP"); if(cn) cn.onclick=()=>gotoPage(1);
  wireListsSheet();
  wireSmartSheet();
  wireRcptSheet(); if(MISS) MISS.wire(); wireTenSheet(); wireCmp(); wireSpend(); wireLook(); wireAisleMap(); wireShopMenu(); wireShops(); wireListAsk(); wireHome(); wireOcc(); if(changeNow()==="occ") wireChange(); wireGiven(); wireShare1(); wirePriceDiag(); wireCards(); wireStuck(); wireBaNew(); wireLocDiag(); wireRptSheet(); wireRstSheet(); wireShare(); wireJoin(); { const lj=app.querySelector("#lockJoin"); if(lj) lj.onclick=joinOpen; }
  wireUserTiles();
}
function wireSettingsPage(){   // v1.19 Settings is its own page (was an overlay sheet); v1.20 slides in/out
  const bk=app.querySelector("#setBack"); if(bk) bk.onclick=()=>{ optQuery=""; gotoPage(settingsFrom); };   // ‹ back slides to where we came from
  const pns=app.querySelector("#planNavS"), wks=app.querySelector("#weekNavS"); if(pns) pns.onclick=()=>goTab("recipes"); if(wks) wks.onclick=()=>goTab("week");   // Plan tab; v4.11: a search stays, as the page does (openSettings)
  const cn=app.querySelector("#cartNav"); if(cn) cn.onclick=()=>gotoPage(1);   // Shop lies to the left → slides in from the left
  const ol=app.querySelector("#optLook"); if(ol) ol.onclick=()=>{ if(tileLook()) lookArea="page"; _lookY=window.scrollY||0; setLook=true; optQuery=""; render(); window.scrollTo(0,0); };
  const otl=app.querySelector("#optTileLook"); if(otl) otl.onclick=()=>{ if(!tileLook()) lookArea="tiles"; _lookY=window.scrollY||0; setLook=true; optQuery=""; render(); window.scrollTo(0,0); };   // v3.75: Advanced tile look (v3.92: in Look, under Advanced look)
  app.querySelectorAll("[data-lk-area]").forEach(b=>b.onclick=()=>{ if(lookArea!==b.dataset.lkArea){ lookArea=b.dataset.lkArea; render(); window.scrollTo(0,0); } });   // v3.49
  const oll=app.querySelector("#optLookLocked"); if(oll) oll.onclick=()=>showToast("Advanced look will be an extra. Your styles, and everything on this page, keep working.");   // v3.48
  const lb=app.querySelector("#lookBack"); if(lb) lb.onclick=()=>{ if(!setLook){ optGo(OPT_SUB[optPg] ? OPT_SUB[optPg].back : ""); return; }
    setLook=false; chipMenu=""; render(); const y=_lookY; window.scrollTo(0,y); requestAnimationFrame(()=>window.scrollTo(0,y)); };
  const os=app.querySelector("#optSearch"); if(os){
    os.oninput=e=>{ optQuery=e.target.value; os.parentElement.classList.toggle("has", !!optQuery); filterOptions(); };
    os.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); os.blur(); } }; }
  const oc=app.querySelector("#optSearchClear"); if(oc) oc.onclick=()=>{ optQuery=""; const i=app.querySelector("#optSearch");
    if(i){ i.value=""; i.parentElement.classList.remove("has"); i.focus(); } filterOptions(); };
  app.querySelectorAll("[data-optgo]").forEach(b=>b.onclick=()=>optGo(b.dataset.optgo));   // v3.72
  const opv=app.querySelector("#optPrivacy"); if(opv) opv.onclick=e=>{ e.preventDefault(); privErr=false; optGo("Privacy"); };   // v3.74: inside Settings; the address stays, for a long press
  wireInbox(); if(optPg==="Privacy") privLoad(); const opa=app.querySelector("#privAgain"); if(opa) opa.onclick=()=>{ privErr=false; render(); };
  app.querySelectorAll("[data-optfold]").forEach(b=>b.onclick=()=>{ const k=b.dataset.optfold, on=!optFolds.has(k); if(on) optFolds.add(k); else optFolds.delete(k); if(on && k==="People"){ _accessFor=""; accessCheck(); }   // v3.74: classes only, never render()
    b.setAttribute("aria-expanded", String(on)); groupOptions(); });
  wireOptions();
  wireEditSheet();
  wireRcptSheet(); if(MISS) MISS.wire(); wireTenSheet(); wireCmp(); wireSpend(); wireLook(); wireAisleMap(); wireShopMenu(); wireShops(); wireListAsk(); wireHome(); wireOcc(); wireGiven(); wireShare1(); wirePriceDiag(); wireCards(); wireStuck(); wireBaNew(); wireLocDiag(); wireRptSheet(); wireRstSheet(); wireShare(); wireJoin(); { const lj=app.querySelector("#lockJoin"); if(lj) lj.onclick=joinOpen; }   // v2.09: Settings has no smart sheet, so the receipt sheet is wired here on its own
  const ub=app.querySelector("#undoBtn"); if(ub) ub.onclick=()=>{ if(toastAction) toastAction.fn(); }; { const um=app.querySelector("#undoMore"); if(um) um.onclick=()=>{ if(toastAction && toastAction.more) toastAction.more.fn(); }; }
}
/* v1.77 item 3: which sections are folded. Keyed by the section's own name rather than its index, so
   adding or reordering a section cannot silently fold a different one. Everything started open: this
   makes Settings foldable, it does not decide for anyone which parts they never use — with the one
   exception OPT_COLL_DEFAULT names below, which v2.00 added and argues for there. */
/* v2.00: the sections nobody opens a grocery list's Settings to find. optColl() starts empty, which
   means "nothing folded", so a default has to be NAMED rather than assumed. Between a person and
   Sort, Smart add or Measurements sat nine appearance slots, four margin steppers, two colour
   pickers with eleven swatches each, and per-bar size and place controls — real preferences, every
   one, and none of them the reason anybody opens this page. Folded by default, never hidden: one tap
   opens any of them and the choice sticks from then on. Appearance keeps Theme, Wallpaper and Text
   size open, being the three with an immediate visible effect. Only the ABSENT case takes this
   default, so anyone who has already folded or unfolded anything keeps exactly what they chose.
   v2.18: everyday Tiles is open by default now that its colours moved to the look page; the look page's sections start folded, as its index. */
/* v2.18 (R12): Settings has two layers — everyday settings, and "Customise the look" on its own page — and a
   search across both. Memory only: the look page is where you are, not a preference, and a search left on would
   make Settings look broken the next day. var, not let: boot-order rule. */
var setLook = false, optQuery = "", _lookY = 0;
var lookArea = "page";   // v3.49: which area the Advanced look page shows — memory only. var: boot-order rule
/* v3.48 (the household: "the advanced look should be a feature that could be paid for in future"): the extras — what may one day
   be paid for — are asked for here and only here. Today every phone has them; ml_noextras = "1" takes them away (the tests, and
   the shape a real entitlement will take). A shortcut: decided on the phone, so it is not a paywall (docs/parked.md). */
const EXTRAS = { look:"Advanced look" };
function hasExtra(k){ if(!EXTRAS[k]) return false; try{ return localStorage.getItem("ml_noextras") !== "1"; }catch(e){ return true; } }
var optDiagOpen = false;   // v3.23: Settings › Help › Diagnostics folded; memory only, closed each launch. var: boot-order rule
const LOOK_SECTS = new Set(["Layout & motion", "Colour", "Bars and overlays", "The + button", "Category headings", "Tile colours and shape", "Sliders"]);   // v3.50: "Sheets" is called "Sliders" (the household). v2.85: Count and unit (v3.24: gone)
const LOOK_AREA = { "Layout & motion":"page", "Colour":"page", "Bars and overlays":"bars", "The + button":"plus", "Category headings":"heads", "Tile colours and shape":"tiles", "Sliders":"sheets" };   // v3.49 (v3.50: Sheets → Sliders)
/* v3.75 (the household: "move the headings and tiles into shopping as an advanced tile setting … in the tile section"): two pages share the
   one machinery. Look › Advanced look has Page, Bars and Sliders; Look › Advanced tile look (v3.92; it was in Shopping) has Tiles and Headings. Which one shows
   follows from the area, so going back, the app's own reloads and the search need nothing more. */
const LOOK_PAGES = { app:[["page","Page"],["bars","Bars"],["plus","+ button"],["sheets","Sliders"]], tile:[["tiles","Tiles"],["heads","Headings"]] };
function tileLook(){ return lookArea==="tiles" || lookArea==="heads"; }
const lookName = area => area==="tiles" || area==="heads" ? "Advanced tile look" : "Advanced look";
/* v3.72 (the household picked "Cards"): Settings is a short first screen — the search, Language and the sections — and each
   section opens a page of its own, in cards. v3.74 (the household): five sections that follow the app — Look, Shopping, Planning,
   Account, and Help on its own; in each, a group is one card with its name at its top, as on Look. Nothing folds any more (ml_optcoll, the folded sections, is no
   longer read or written). A few settings have a page inside their section (OPT_SUB): in the template they sit between two
   .optsubat markers, after the row (data-optgo) that opens them. One page's rows at a time is done with classes in groupOptions,
   so every row is always in the page and the search still finds it. var: boot-order rule. */
var optPg = "";   // "" the first screen, a section's name, or an OPT_SUB page; memory only, so a launch opens the first screen (v3.74: kept over the app's own reloads, see reloadHere; v4.11: and over a look at Shop or Plan, see openSettings)
const OPT_SUB = { "Your account":{ sect:"Account", back:"Account" }, "Your setup":{ sect:"Account", back:"Account" }, "Privacy":{ sect:"Account", back:"Account" },
  "Leave or erase":{ sect:"Account", back:"Account" }, "Feedback received":{ sect:"Help", back:"Help" } };
/* v3.74 (the household, of Store, Sort, Fly to cart and History: "instead of opening a new page … I'd like it to drop down below"): rows that open in place. Written like
   a page inside a section (between the .optsubat markers), but the row is a data-optfold and its rows show under it while it is open. Open until the
   section is left; a page becomes a fold by moving its name here. var: boot-order rule. */
const OPT_FOLD = { "Icons":"Look", "Behaviour":"Shopping", "Fly to cart":"Shopping", "Adding":"Shopping", "Prices":"Shopping", "Membership":"Shopping", "Memberships":"Shopping", "People":"Account", "History":"Account", "Backup":"Account", "Restore":"Account", "From this phone":"Account", "From online":"Account" };
const OPT_FOLD_IN = { "Fly to cart":"Behaviour", "Memberships":"Membership", "Restore":"Backup", "From this phone":"Restore", "From online":"Restore" };   // v3.75: a fold inside a fold: it shows only while the ones around it are open
const foldPath = k => { const a = []; for(let x=k; x; x=OPT_FOLD_IN[x]) a.push(x); return a; };   // the fold and those around it
/* v3.77 (the household: "I would like the setting to be fitting in one page"): a fold that holds a whole group. Its rows keep their names and their (i), as on the page itself */
const OPT_FOLD_GROUP = new Set(["Behaviour", "Adding", "Prices", "Membership"]);
var optFolds = new Set();
const OPT_SECT_IC = { "Look":()=>PALETTE_SVG, "Shopping":()=>CART2_SVG, "Planning":()=>CALP_SVG, "Account":()=>ME_SVG, "Help":()=>HELP_SVG };
const OPT_FLY_NAME = { off:"Off", fast:"Fast", normal:"Normal", slow:"Slow" };
/* v3.74 (the household: "when I change the style, it goes back to the setting page instead of staying inside the look page"): a
   style, Reset look and an update all reload the app. When the app reloads ITSELF while Settings is open it
   comes back to the same page, at the same place: written down just before, read once here. Closing the app and opening it again
   still starts on the first screen. Every reload the app makes goes through reloadHere(), never location.reload(). */
var _optYAt = 0, _optY = null;   // where the page was scrolled to, until the first draw has put it back
function reloadHere(){
  try{ if(optOpen) sessionStorage.setItem("ml_backto", JSON.stringify({ pg:optPg, look:setLook, area:lookArea, folds:[...optFolds], y:Math.round(window.scrollY||0), ly:_lookY, from:settingsFrom })); else sessionStorage.removeItem("ml_backto"); }catch(e){}
  location.reload(); }
try{ const b = sessionStorage.getItem("ml_backto"); sessionStorage.removeItem("ml_backto");
  const o = b === "styles" ? { pg:"Look" } : JSON.parse(b || "null");   // "styles": the Manage styles page of v3.73 or older, just before it updated to this one
  if(o && optOpen){ if(OPT_SECT_IC[o.pg] || OPT_SUB[o.pg]) optPg = o.pg;
    setLook = !!o.look; (Array.isArray(o.folds) ? o.folds : []).forEach(k => { if(OPT_FOLD[k]) optFolds.add(k); }); if(Object.values(LOOK_AREA).includes(o.area)) lookArea = o.area;
    _lookY = +o.ly || 0; _optY = +o.y || 0; if(o.from === 0) settingsFrom = 0; } }catch(e){}
function optBackTo(){ if(typeof _optY !== "number") return; const y = _optY, at = Date.now(), go = () => { if(typeof _optY === "number" && Math.abs((window.scrollY||0) - y) > 1) window.scrollTo(0, y); };
  if(!_optYAt){ _optYAt = at; const off = () => { _optY = null; }; ["pointerdown", "wheel", "keydown"].forEach(e => addEventListener(e, off, { once:true, passive:true, capture:true })); setTimeout(off, 1200); [60, 250, 600, 1100].forEach(ms => setTimeout(go, ms)); }
  go(); requestAnimationFrame(go); }   // for a second, or until the person touches the page: the list and its styles can still redraw it shorter, then longer
/* v3.74 (the household: privacy "opens a page, it's a different background"): Settings › Account › Privacy shows the text of
   /privacy.html, read from that file, so the page for links from outside and this one can never say two things. Kept with the
   version's other files, so it opens offline after the first time. */
var privTxt = "", privBusy = false, privErr = false;   // var: boot-order rule
function privLoad(){ if(privTxt || privBusy || privErr) return; privBusy = true;
  fetch("/privacy.html?v=" + APP_VERSION.slice(1)).then(r => { if(!r.ok) throw 0; return r.text(); }).then(h => {
    const m = new DOMParser().parseFromString(h, "text/html").querySelector("main"); if(!m) throw 0;
    m.querySelectorAll(".back, script, style").forEach(e => e.remove());   // its own ways back: this page has Settings'
    m.querySelectorAll(".card, .muted").forEach(e => { e.className = e.className === "card" ? "pvcard" : "pvmuted"; });
    privTxt = m.innerHTML; }).catch(() => { privErr = true; }).then(() => { privBusy = false; if(optOpen && optPg === "Privacy") render(); }); }
function privHTML(){ return `<div class="privbox" lang="en">${privTxt || (privErr ? `<p role="alert">${t("Couldn't load this page. Check the signal and try again.")}</p><button class="storechip" id="privAgain">${t("Try again")}</button>` : `<p role="status"><span class="spin" aria-hidden="true"></span> ${t("Loading…")}</p>`)}</div>`; }
const optIc = svg => `<span class="optic" aria-hidden="true">${svg(19)}</span>`;
function optStoreVal(){ return storeSel==="auto" ? t("Auto-detect") : storeSel==="home" ? t("Home") : storeSel==="other" ? t("Other") : (storeName(storeById(storeSel)) || t("Other")); }
/* Every section on one page: only for the test suites that drive a control and not the way to it (they store ml_optcoll "[]").
   v372.js goes through the pages as a person does, and checks that every control can be reached. */
function optFlat(){ try{ return !!navigator.webdriver && localStorage.getItem("ml_optcoll")==="[]"; }catch(e){ return false; } }
function optGo(pg){ chipMenu=""; optFolds.clear(); optPg=pg||""; optQuery=""; render(); window.scrollTo(0,0);
  const z=app.querySelector(".optpage"); if(z && TRANS_SPD[transSpd]) z.classList.add(optPg ? "optin" : "optback"); }
/* v1.77 item 3: fold each section's rows into a body of their own. The template emits headers and rows
   as flat siblings — a section IS "this header and everything up to the next one" — so the grouping is
   read from that rather than written into the template, which would have meant cutting several nested
   conditionals apart. Idempotent: it runs on every render and re-groups whatever it finds, so a body it
   built last time is simply rebuilt. */
/* v2.32 (the household's item 2): an explanation under a setting folds behind an (i) beside the setting's name — Settings reads
   as a list of choices, and the why is one tap away. Done on the drawn page, like groupOptions, so every .opthint in the
   template gets it without each being rewritten. Two hints under one setting share its (i). A hint that does not sit under a
   setting stays open. Toggling only flips classes — never render() (the v2.18 rule: the page must not rebuild). */
function infoBubbles(){ const page=document.querySelector(".optpage"); if(!page) return;
  page.querySelectorAll(".optsw").forEach(g=>{ const l=g.closest(".optrow") && g.closest(".optrow").querySelector(".optlabel");   // v3.72: said as one switch with a name
    g.setAttribute("role","group"); if(l) g.setAttribute("aria-label", l.textContent.trim());
    g.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed", b.classList.contains("on")?"true":"false")); });
  page.querySelectorAll(".opthint:not([data-ib])").forEach((h,i)=>{ h.dataset.ib="1";
    let p=h.previousElementSibling; while(p && p.classList.contains("opthint")) p=p.previousElementSibling;
    const lab=!p ? null : p.classList.contains("optsub") ? p : p.classList.contains("optrow") ? p.querySelector(":scope > .optlabel") : null;   // v3.74: a group's name can have an (i) too
    if(!lab){ h.classList.add("opthint-open","optloose"); return; }
    let b=p.querySelector(":scope > .infobtn");
    if(!b){ b=document.createElement("button"); b.type="button"; b.className="infobtn"; b.textContent="i";
      b.setAttribute("aria-expanded","false"); b.setAttribute("aria-label","What is this?"); b._hints=[];
      b.onclick=e=>{ e.stopPropagation(); const on=b.getAttribute("aria-expanded")!=="true";
        b._hints.forEach(x=>x.classList.toggle("opthint-open", on)); b.setAttribute("aria-expanded", on?"true":"false"); optCards(); };
      if(p.matches(".optsub, .optrow-num, .optrow-wide, .optrow-col")) lab.appendChild(b); else lab.after(b); }
    b._hints.push(h); }); }
function groupOptions(){
  const page=document.querySelector(".optpage"); if(!page) return;
  const flat=optFlat(), sec=OPT_SUB[optPg] ? OPT_SUB[optPg].sect : optPg;
  page.classList.toggle("flat", flat); page.classList.toggle("optsec", !flat && !!optPg); page.dataset.pg=optPg; page.classList.toggle("optinsub", !flat && !!OPT_SUB[optPg]);
  /* unwrap anything a previous pass built, so the sibling walk always sees the flat markup */
  page.querySelectorAll(".optgrpbody").forEach(b=>{ const p=b.parentNode;
    while(b.firstChild) p.insertBefore(b.firstChild, b);
    b.remove(); });
  let firstMain=true, firstLook=true;
  [...page.querySelectorAll(".optsect")].forEach(h=>{
    const name=h.dataset.sect||"";
    const body=document.createElement("div");
    body.className="optgrpbody";
    let n=h.nextSibling;
    while(n && !(n.nodeType===1 && n.classList && n.classList.contains("optsect"))){
      const next=n.nextSibling; body.appendChild(n); n=next;
    }
    h.insertAdjacentElement("afterend", body);
    const layer = LOOK_SECTS.has(name) ? "look" : "main";
    h.dataset.layer = layer; body.dataset.layer = layer;
    const off = layer==="look" && LOOK_AREA[name] && LOOK_AREA[name]!==lookArea; h.classList.toggle("areaoff", !!off); body.classList.toggle("areaoff", !!off);
    h.classList.toggle("layerfirst", layer==="look" ? (firstLook && !off) : firstMain);   // v3.49: the first VISIBLE look section
    if(layer==="look"){ if(!off) firstLook=false; } else firstMain=false;
    if(layer==="look" && !h.querySelector(".optlayertag")){ const c=h.querySelector(".optcaret");
      const tag=document.createElement("span"); tag.className="optlayertag"; tag.textContent=t(lookName(LOOK_AREA[name]));
      if(c) h.insertBefore(tag, c); else h.appendChild(tag); }
    h.setAttribute("aria-expanded", "true"); if(layer==="main" && !flat) h.removeAttribute("aria-expanded");
    body.dataset.sc=name; if(layer==="main") h.onclick=()=>optGo(name);   // v3.72: a section is a page; the look page's are chosen by the area picker
    if(layer==="main"){ h.classList.toggle("optoff", !flat && !!optPg); body.classList.toggle("optoff", !flat && sec!==name);
      let sub="", diag=false; [...body.children].forEach(k=>{ if(k.classList.contains("optsubat")){ sub=k.dataset.optsub; return; }
        k.classList.toggle("optinfold", !!OPT_FOLD[sub] || diag); k.classList.toggle("optingrp", OPT_FOLD_GROUP.has(sub)); if(k.id==="optDiagFold") diag=true;   // v3.74 (the household: "it doesn't tell me that's the main menu … and all the sub menu below"): the diagnostics look like what the other rows open if(OPT_FOLD[sub]) k.dataset.fold=sub;
        { const n=foldPath(sub).length; k.classList.toggle("optinfold2", n===2); k.classList.toggle("optinfold3", n>2); }
        if(OPT_FOLD[sub]) k.classList.toggle("optoff", !flat && (!!OPT_SUB[optPg] || foldPath(sub).some(x=>!optFolds.has(x))));
        else k.classList.toggle("optoff", !flat && sub!==(OPT_SUB[optPg] ? optPg : "")); }); }
  });
  filterOptions();
}
/* v2.18 (R12): the search. Classes only — no render — so the field keeps its focus and the keyboard stays up.
   A section whose NAME matches shows whole; otherwise each row shows if its text matches (every word, any order),
   a subhead shows with any row under it (or whole, if the subhead itself matches), and a note shows with the
   row above it. Folded sections open while searching. Runs again after every render, so a setting changed
   from the results keeps the results. */
function optNorm(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/color/g,"colour").replace(/gray/g,"grey"); }
function filterOptions(){ const page=document.querySelector(".optpage"); if(!page) return;
  const q=optNorm(optQuery).trim(), words=q.split(/\s+/).filter(Boolean);
  page.classList.toggle("searching", words.length>0);
  page.querySelectorAll(".optnomatch").forEach(e=>e.classList.remove("optnomatch"));
  const none=page.querySelector("#optNoMatch");
  const acts=[...page.querySelectorAll("[data-optact]")]; acts.forEach(b=>{ b.hidden=true; });   // v3.23: the actions, shown only by a matching search
  if(!words.length){ if(none){ none.hidden=true; none.textContent=""; } optCards(); return; }
  const hit=t=>{ const n=optNorm(t); return words.every(w=>n.includes(w)); };
  let any=0;
  acts.forEach(b=>{ if(hit(b.textContent)){ b.hidden=false; any++; } });
  page.querySelectorAll(".optsect").forEach(h=>{ const body=h.nextElementSibling;
    if(!body || !body.classList.contains("optgrpbody")) return;
    const secHit=hit(h.dataset.sect||"") || (appLang!=="en" && hit(t(h.dataset.sect||"")));   // v2.45 the shown name too
    let shown=0, sub=null, subHit=false, grpHit=false, subShown=0, lastShown=false;
    const closeSub=()=>{ if(sub && !subHit && !subShown) sub.classList.add("optnomatch"); };
    for(const k of [...body.children]){
      if(k.classList.contains("optdanger")){   // v3.56: the leave-or-erase block — each button is a row of its own, its line goes with it
        let dShown=0, dLast=false; const all=hit(k.dataset.find||"");
        for(const d of [...k.children]){ const note=d.classList.contains("optdhint");
          const sh = secHit || subHit || all ? true : (note ? dLast : hit(d.textContent));
          if(sh){ if(!note) dShown++; } else d.classList.add("optnomatch");
          if(!note) dLast=sh; }
        if(dShown){ shown++; subShown++; lastShown=true; } else { k.classList.add("optnomatch"); lastShown=false; }
        continue; }
      if(k.classList.contains("optgap")){ closeSub(); sub=null; subHit=grpHit=false; lastShown=false; continue; }   // v3.74: a group with no title after one with
      if(k.classList.contains("optsub")){ closeSub(); sub=k; const h1=!secHit && hit(k.textContent+" "+(k.dataset.find||"")), inF=k.classList.contains("optinfold"); subHit = h1 || (inF && grpHit); if(!inF) grpHit=h1; subShown=0; lastShown=false; continue; }
      const isNote=(k.tagName==="P" || k.tagName==="DIV") && !k.classList.contains("optrow") && !k.querySelector("button,input,select,textarea");
      const show = secHit || subHit ? true : (isNote ? lastShown : hit(k.textContent+" "+(k.dataset.find||"")));
      if(show){ shown++; subShown++; } else k.classList.add("optnomatch");
      if(!isNote) lastShown=show;
    }
    closeSub();
    if(shown || secHit) any++; else { h.classList.add("optnomatch"); body.classList.add("optnomatch"); }
  });
  if(none){ none.hidden=any>0; none.textContent=any>0 ? "" : tf("No settings match “{q}”.", { q:optQuery.trim() }); }
  optCards();
}
/* v3.72: the cards. The rows stay flat siblings (the search and the page both walk them); a card is only its first and last row
   getting the round corners. A gap and a group's name (.optsub) start a new one; in Advanced look, and on a page inside a section, so
   does a loose note. Classes only, never render(). */
function optNote(k){ return (k.tagName==="P" || k.tagName==="DIV") && !k.matches(".optrow, .optsub, .snaprow, .rcbusy, .rpterr, .optdanger, .stylebox, .acctbox, .privbox, .membstat, .histlist")
  && !k.querySelector("button,input,select,textarea") && (!k.classList.contains("opthint") || k.classList.contains("optloose")); }
function optCards(){ const page=document.querySelector(".optpage"); if(!page) return;
  const all=page.classList.contains("flat") || page.classList.contains("searching");
  page.querySelectorAll(".optgrpbody").forEach(b=>{ let prev=null; const main=b.dataset.layer!=="look", own=!all && OPT_SUB[page.dataset.pg];
    const end=()=>{ if(prev) prev.classList.add("cdend"); prev=null; };
    for(const k of b.children){ k.classList.remove("cdtop","cdend");
      if(!all && k.matches(".optsub.optinfold")) continue;   // v3.74: the name of what a fold opens is on its row
      if(k.matches(".optgap")){ end(); continue; }
      if(k.matches(".optsub")){ if(k.classList.contains("optnomatch") || (!all && k.classList.contains("optoff"))) continue; end();
        if(main){ k.classList.add("optcell"); if(!prev) k.classList.add("cdtop"); prev=k; } continue; }   // v3.74 (the household: the other pages "presented a bit differently to the looks"): a group's name is the top of its card
      if(k.matches(".optsubat")) continue;
      if(k.classList.contains("optnomatch") || (!all && k.classList.contains("optoff")) || (all && k.classList.contains("optgo"))
        || (k.classList.contains("optdiagx") && !page.classList.contains("searching"))) continue;
      const inFold=!all && k.classList.contains("optinfold") && !k.classList.contains("optingrp");   // v3.74: what a fold opens stays in its card, its explanation said
      if(own && !inFold && k.classList.contains("opthint")){ k.classList.add("optnote"); end(); continue; }   // on its own page a setting's explanation is said, not folded
      if(!inFold && k.classList.contains("opthint") && !k.classList.contains("optloose") && !k.classList.contains("opthint-open")) continue;
      if(k.style.length){ k.style.margin=""; if(optNote(k)){ k.style.fontSize=""; k.style.fontWeight=""; } }   // spacing the rows carried from the one-page layout
      if(!inFold && optNote(k)){ k.classList.add("optnote"); if(!main || own){ end(); continue; } }   // v3.74: inside a group a note stays in its card
      k.classList.add("optcell"); if(!prev) k.classList.add("cdtop"); prev=k; }
    end(); }); }
function wireOptions(){
  app.querySelectorAll("[data-opt-onb]").forEach(b=>b.onclick=()=>{   // v4.11: a switch. Off: asked nothing, the answers kept. On: v2.48, keep only the visit days, ask the rest again
    if(b.dataset.optOnb!=="1"){ onbSet(o=>{ o.off=1; }); _whichOpen=false; render(); return; }
    if(!onbGet().off) return;
    const v=onbGet().visits; try{ localStorage.setItem("ml_onb", JSON.stringify(v ? {fresh:1, visits:v} : {fresh:1})); }catch(e){}
    _onbLater={}; _onbShopsOpen=false; showToast(t("They will ask again")); render(); });
  const optBg=app.querySelector("#optBg"); if(optBg) optBg.onclick=()=>{ optOpen=false; render(); };
  const optS=app.querySelector("#optSheet"); if(optS) optS.onclick=e=>e.stopPropagation();
  const oca=app.querySelector("#optCollapseAll"); if(oca) oca.onclick=()=>{
    if(!shopMode){
      const ids=catList().filter(c=> state.items.some(i=>catShown(i.cat)===c.id)||state.buyAgain.some(e=>catShown(e.cat)===c.id)||c.custom).map(c=>c.id);
      const pc=collapse.planCats||[]; const open=ids.some(id=>!pc.includes(id));
      collapse.planCats = open ? ids.slice() : [];
    } else {
      const ids=catList().filter(c=>state.items.some(i=>catShown(i.cat)===c.id)).map(c=>c.id);
      const open=ids.some(id=>!collapse.cats.includes(id)) || (state.buyAgain.length>0 && collapse.ba);
      collapse.cats = open ? ids.slice() : []; collapse.ba = open ? false : true;
    }
    localStorage.setItem(LS.collapse, JSON.stringify(collapse)); optOpen=false; render(); };
  app.querySelectorAll("[data-opt-lang]").forEach(b=>b.onclick=()=>{ appLang = LANGS.some(l=>l.code===b.dataset.optLang) ? b.dataset.optLang : "en";   // v2.45, v2.55 any language in LANGS
    try{ localStorage.setItem("ml_lang", appLang); }catch(e){} try{ document.documentElement.lang = appLang; }catch(e){} render(); });
  app.querySelectorAll("[data-opt-theme]").forEach(b=>b.onclick=()=>{ if(theme!==b.dataset.optTheme) setTheme(b.dataset.optTheme); });
  /* v1.51 history */
  app.querySelectorAll("[data-hist-list]").forEach(b=>b.onclick=()=>{ histView=b.dataset.histList; histOpen=new Set(); render(); });
  app.querySelectorAll("[data-hist-group]").forEach(b=>b.onclick=()=>{ if(histGroup!==b.dataset.histGroup) setHistGroup(b.dataset.histGroup); });
  app.querySelectorAll("[data-hist-toggle]").forEach(b=>b.onclick=()=>{ const k=b.dataset.histToggle;
    if(histOpen.has(k)) histOpen.delete(k); else histOpen.add(k); render(); });
  const hc=app.querySelector("#optHistClear"); if(hc) hc.onclick=()=>{ histClear(histView||listCode); render(); };
  const orc=app.querySelector("#optRcpt"); if(orc) orc.onclick=()=>rcPick();   // v2.09
  app.querySelectorAll("[data-opt-tester]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_tester", b.dataset.optTester); }catch(e){} swMsg({ t:"cfg", tester:testerOn() }); render(); });   // v3.20
  { const g=app.querySelector("#optSwGet"); if(g) g.onclick=()=>{ if(_swGetBusy) return; _swGetBusy=true; render(); swMsg({ t:"release" }).then(()=>reloadHere()); }; }
  app.querySelectorAll("[data-opt-feed]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_feed", b.dataset.optFeed); }catch(e){} render(); if(feedOn()) feedRefreshMaybe(); });   // v3.19
  app.querySelectorAll("[data-opt-sharepx]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_sharepx", b.dataset.optSharepx); }catch(e){} render(); });   // v2.47
  app.querySelectorAll("[data-opt-rcptask]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_rcptask", b.dataset.optRcptask); }catch(e){} render(); });   // v2.17
  const opc=app.querySelector("#optPriceClear"); if(opc) opc.onclick=()=>{ if(confirm(t("Forget every remembered price, and all the spending, for everyone on this list?"))){ const now=Date.now(); state.prices={}; state.spend=[]; state.clr=Object.assign({}, state.clr, { prices:now, spend:now }); save(); render(); } };
  wireLookPage();   // v3.26: the Advanced look page's handlers
  const ozm=app.querySelector("#optZoomMinus"); if(ozm) ozm.onclick=()=>setDensity(dens()-0.1);
  const ozp=app.querySelector("#optZoomPlus"); if(ozp) ozp.onclick=()=>setDensity(dens()+0.1);
  app.querySelectorAll("[data-opt-sound]").forEach(b=>b.onclick=()=>{ const want=b.dataset.optSound==="1"; if(soundOn!==want) toggleSound(); });
  app.querySelectorAll("[data-opt-fly]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_fly", b.dataset.optFly); }catch(e){} render(); });   // v3.58
  app.querySelectorAll("[data-opt-regnow]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_regnow", b.dataset.optRegnow); }catch(e){} render(); });   // v2.90
  app.querySelectorAll("[data-opt-wake]").forEach(b=>b.onclick=()=>{ try{ localStorage.setItem("ml_wakelock", b.dataset.optWake); }catch(e){} render(); });   // v2.16
  app.querySelectorAll("[data-memb-on]").forEach(b=>b.onclick=()=>{ const [k,v]=b.dataset.membOn.split("|"); const m=memb(); m[k].on=(v==="1"); membSave(m); });   // v2.20 the 10% shop
  app.querySelectorAll("[data-opt-sayshop]").forEach(b=>b.onclick=()=>{ const on=b.dataset.optSayshop==="1"; try{ localStorage.setItem("ml_sayshop", on?"1":"0"); }catch(e){}
    if(!on){ shoppingClear(); save(); } render(); });   // v2.23 R19: turning it off takes your name away at once
  const olv=app.querySelector("#optLeave"); if(olv) olv.onclick=()=>{ leaveList(); };   // v2.25 R26
  const oem=app.querySelector("#optEmpty"); if(oem) oem.onclick=()=>{ emptyList(); };
  /* v2.40 (sign-in by email): Your account */
  const acs=app.querySelector("#acctSend"); if(acs) acs.onclick=()=>acctSend((app.querySelector("#acctEmail")||{}).value);
  /* v2.41 an email and a password */
  const acg=app.querySelector("#acctGo"), acp=app.querySelector("#acctPw");
  const goPw=()=>acctPassword((app.querySelector("#acctEmail")||{}).value, (acp||{}).value);
  if(acg) acg.onclick=goPw;
  if(acp) acp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); goPw(); } };
  const asp=app.querySelector("#acctSetPw"), anp=app.querySelector("#acctNewPw");
  if(asp) asp.onclick=()=>acctSetPassword((anp||{}).value);
  if(anp) anp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); acctSetPassword(anp.value); } };
  const acf=app.querySelector("#acctForgot"); if(acf) acf.onclick=()=>acctForgot((app.querySelector("#acctEmail")||{}).value);
  const acu=app.querySelector("#acctUse"); if(acu) acu.onclick=()=>{ const v=String((app.querySelector("#acctPaste")||{}).value||"").trim();
    if(!_authM || !_auth || !_authM.isSignInWithEmailLink(_auth, v)){ acct={ sent:(acct&&acct.sent)||"", err:"That isn't the sign-in link. Copy the whole link from the email." }; render(); return; }
    acctComplete(v); };
  const aco=app.querySelector("#acctOut"); if(aco) aco.onclick=acctSignOut;
  const acd=app.querySelector("#acctDel"); if(acd) acd.onclick=()=>{ acctDelete(); };
  const ofg=app.querySelector("#optForget"); if(ofg) ofg.onclick=()=>{ forgetPhone(); };
  app.querySelectorAll("[data-memb-num]").forEach(b=>b.onclick=()=>{ const [k,f,d]=b.dataset.membNum.split("|"); const m=memb(); m[k][f]=(+m[k][f]||0)+(+d); state.memb=membNorm(m); save(); render(); });
  app.querySelectorAll("[data-memb-used]").forEach(b=>b.onclick=()=>{ const [k,v]=b.dataset.membUsed.split("|"); const m=memb(); membMark(m,k,v==="1"); membSave(m); });
  app.querySelectorAll("[data-memb-list]").forEach(b=>b.onclick=()=>tenOpen(b.dataset.membList));
  app.querySelectorAll("[data-opt-talkrec]").forEach(b=>b.onclick=()=>{ setTalkRec(b.dataset.optTalkrec==="1"); render(); });
  app.querySelectorAll("[data-pred-on]").forEach(b=>b.onclick=()=>{ predictCfg.on=(b.dataset.predOn==="1"); savePredictCfg(); render(); });   // B4 predictions
  app.querySelectorAll("[data-pred-freq]").forEach(b=>b.onclick=()=>{ predictCfg.freq=b.dataset.predFreq; savePredictCfg(); render(); });
  app.querySelectorAll("[data-pred-day]").forEach(b=>b.onclick=()=>{ predictCfg.day=+b.dataset.predDay; savePredictCfg(); render(); });
  app.querySelectorAll("[data-tiledisp]").forEach(b=>b.onclick=()=>setDispBase(b.dataset.tiledisp));   // v1.29 sets the display base only; grouping is separate
  app.querySelectorAll("[data-opt-tileall]").forEach(b=>b.onclick=()=>{ const on=b.dataset.optTileall==="1"; if(tileAll()!==on) setTileAll(on); });   // v3.24
  wireUserTiles();
  app.querySelectorAll("[data-opt-wall]").forEach(b=>b.onclick=()=>{ if(wall!==b.dataset.optWall) setWall(b.dataset.optWall); });
  const wc=app.querySelector("[data-opt-wallcustom]");
  if(wc){ wc.oninput=()=>{ _colorPicking=true; colorPeek(true); setWall(wc.value, true); };
          wc.onchange=()=>{ setWall(wc.value, true); if(document.activeElement!==wc) endColorPick(); };
          wc.onblur=()=>{ endColorPick(); }; }
  app.querySelectorAll("[data-opt-wallpos]").forEach(b=>b.onclick=()=>{ if(wallPos!==b.dataset.optWallpos) setWallPos(b.dataset.optWallpos); });
  app.querySelectorAll("[data-opt-caton]").forEach(b=>b.onclick=()=>{ const v=b.dataset.optCaton==="1"; if(catOn!==v) setCatOn(v); });
  app.querySelectorAll("[data-opt-subon]").forEach(b=>b.onclick=()=>{ const v=b.dataset.optSubon==="1"; if(subOn!==v) setSubOn(v); });
  wireSiri(); wireVoice();   // v2.60; v2.64 the dictation sheet renders here too
  app.querySelectorAll("[data-opt-addside]").forEach(b=>b.onclick=()=>pickAddSide(b.dataset.optAddside));
  app.querySelectorAll("[data-opt-tabup]").forEach(b=>b.onclick=()=>tabUp(b.dataset.optTabup));
  app.querySelectorAll("[data-opt-addup]").forEach(b=>b.onclick=()=>{ const [pg, k]=b.dataset.optAddup.split("|"); addOrderUp(pg, k); render(); });
  app.querySelectorAll("[data-opt-addcol]").forEach(b=>b.onclick=()=>{ setAddCol(b.dataset.optAddcol); render(); });
  app.querySelectorAll("[data-opt-smart]").forEach(b=>b.onclick=()=>{ const want=b.dataset.optSmart==="1"; if(smartOn()!==want) setSmart(want); });
  app.querySelectorAll("[data-opt-units]").forEach(b=>b.onclick=()=>setUnitsMode(b.dataset.optUnits));
  app.querySelectorAll("[data-opt-mealslots]").forEach(b=>b.onclick=()=>setMealSlots(b.dataset.optMealslots==="1"));
  { const b=app.querySelector("#optTimerTest"); if(b) b.onclick=planTimerTest; }   // v3.81
  app.querySelectorAll("[data-opt-soc]").forEach(b=>b.onclick=()=>socMode(b.dataset.optSoc)); socWire();
  { const a=app.querySelector("#optCookLess"), b=app.querySelector("#optCookMore"); if(a) a.onclick=()=>setCookFor(cookFor()-1); if(b) b.onclick=()=>setCookFor(cookFor() ? cookFor()+1 : 2); }   // v4.14
  app.querySelectorAll("[data-opt-stepamt]").forEach(b=>b.onclick=()=>setStepAmt(b.dataset.optStepamt==="1"));
  app.querySelectorAll("[data-opt-catemoji]").forEach(b=>b.onclick=()=>{ const want=b.dataset.optCatemoji==="1"; if(catEmojiOn()!==want) setCatEmoji(want); });
  app.querySelectorAll("[data-opt-iconstyle]").forEach(b=>b.onclick=()=>{ if(iconStyle()!==b.dataset.optIconstyle) setIconStyle(b.dataset.optIconstyle); });
  app.querySelectorAll("[data-opt-itememoji]").forEach(b=>b.onclick=()=>{ const want=b.dataset.optItememoji==="1"; if(itemEmojiOn()!==want) setItemEmoji(want); });
  app.querySelectorAll("[data-opt-qlook]").forEach(b=>b.onclick=()=>applyQuickLook(b.dataset.optQlook));   // v3.02 (U1)
  app.querySelectorAll("[data-opt-reglay]").forEach(b=>b.onclick=()=>setReg("ml_reglay", b.dataset.optReglay)); app.querySelectorAll("[data-opt-regcat]").forEach(b=>b.onclick=()=>setReg("ml_regcat", b.dataset.optRegcat)); app.querySelectorAll("[data-opt-tilesty]").forEach(b=>b.onclick=()=>setReg("ml_tilesty", b.dataset.optTilesty));   // v4.11
  app.querySelectorAll("[data-opt-rlook]").forEach(b=>b.onclick=()=>applyRecipeLook(b.dataset.optRlook));   // v3.92: the recipes on Plan
  app.querySelectorAll("[data-opt-apart]").forEach(b=>b.onclick=()=>setLooksApart(b.dataset.optApart==="1"));
  { const b=app.querySelector("#optShops"); if(b) b.onclick=()=>shopsOpen(); }   // v4.11 (O: "the shops need a place in Settings too"): js/shops.js
  const rai=app.querySelector("#optResetAI"); if(rai) rai.onclick=aiResetStore;
  app.querySelectorAll("[data-opt-style]").forEach(b=>b.onclick=()=>{ if(styl()!==b.dataset.optStyle) setStyle(b.dataset.optStyle); });
  app.querySelectorAll("[data-switch-user]").forEach(b=>b.onclick=()=>{ const nm=b.dataset.switchUser; if(nm && nm!==me){ me=nm; localStorage.setItem(LS.me, nm); } optOpen=false; render(); });
  const osh=app.querySelector("#optShare"); if(osh) osh.onclick=()=>inviteHome();
  /* v2.44 (members by account): Settings › People */
  app.querySelectorAll("[data-access-rm]").forEach(b=>b.onclick=()=>{ const id=b.dataset.accessRm, nm=b.dataset.accessNm||"Someone";
    if(!confirm(tf("Remove {x} from this list? Their phone loses it, and the invite link is turned off.", { x:nm }))) return;
    /* their name goes too, unless another of their phones is still on the list; the entry itself goes where the database can take it out (it used up a place) */
    const other = Object.keys((accessInfo && accessInfo.acl) || {}).some(x=>x!==id && accessInfo.acl[x]===true && (accessInfo.names||{})[x]===nm);
    accessWrite(Object.assign({ joinKey:shutKey(), openUntil:0 }, accessOff(id)), tf("{x} removed", { x:nm }), ()=>{ if(!other && nm!==me && (state.members||[]).includes(nm)){ state.members=state.members.filter(m=>m!==nm); save(); } }); });
  const acl=app.querySelector("#accessClose"); if(acl) acl.onclick=()=>accessWrite({ openUntil:0 }, "Closed — only the current link lets someone new in");
  const ank=app.querySelector("#accessNewKey"); if(ank) ank.onclick=()=>{ if(!confirm(t("Turn the link off? It stops working for anyone not already on the list."))) return;
    accessWrite({ joinKey:shutKey(), openUntil:0 }, "The link is off"); };
  const oex=app.querySelector("#optExport"); if(oex) oex.onclick=exportListText;
  const occ=app.querySelector("#optCardsCopy"); if(occ) occ.onclick=cardsCopySave; const ocb=app.querySelector("#optCardsBack"); if(ocb) ocb.onclick=cardsCopyLoad;   // v3.43 card copies
  const obk=app.querySelector("#optBackup"); if(obk) obk.onclick=backupToFile;   // v2.15 backups
  const orf=app.querySelector("#optRestoreFile"); if(orf) orf.onclick=restorePick;
  app.querySelectorAll("[data-snaprestore]").forEach(b=>b.onclick=()=>{ const s=snapList(listCode)[+b.dataset.snaprestore]; if(!s) return;
    rst={ list:s.list, label:tf("The backup from {x}", { x:new Date(s.at).toLocaleDateString(dateLoc(),{weekday:"long",day:"numeric",month:"long"}) }) }; render(); });
  const sva=app.querySelector("#srvAgain"); if(sva) sva.onclick=()=>{ srvBakFetch(); render(); };
  app.querySelectorAll("[data-srvrestore]").forEach(b=>b.onclick=()=>{ const s=srvBak && srvBak.code===listCode && (srvBak.list||[])[+b.dataset.srvrestore]; if(!s) return;   // v2.99: a weekly backup from the database
    let L=null; try{ L=JSON.parse(s.json); }catch(e){}
    if(!L || typeof L!=="object"){ showToast("That backup can't be read."); return; }
    rst={ list:L, label:tf("The backup from {x}", { x:new Date(s.at).toLocaleDateString(dateLoc(),{weekday:"long",day:"numeric",month:"long"}) }) }; render(); });
  const osl=app.querySelector("#optSendList"); if(osl) osl.onclick=shareListText;   // v2.13: was the Shop page's top-right button
  const oc13=app.querySelector("#optCats13"); if(oc13) oc13.onclick=()=>{ if(confirm(t("Move this list to the new categories? A backup is kept in Settings › Account."))) switchToCats13(); };   // v2.57 item 4
  const orp=app.querySelector("#optReport"); if(orp) orp.onclick=()=>{ rpt={ text:"" }; render(); };
  const vf=app.querySelector("#verFoot"); if(vf){ let _dt; const _cancel=()=>clearTimeout(_dt);
    vf.onpointerdown=()=>{ _dt=setTimeout(()=>{ diagOpen=true; render(); }, 550); };
    vf.onpointerup=_cancel; vf.onpointerleave=_cancel; vf.onpointercancel=_cancel; }
  const od=app.querySelector("#optDiag"); if(od) od.onclick=()=>{ diagOpen=true; render(); };
  const oui=app.querySelector("#optUid"); if(oui) oui.onclick=()=>{ if(hasClipboard()) copyText(myUid()).then(()=>showToast("Copied"), ()=>showToast(myUid())); else showToast(myUid()); };   /* for the record admin/{uid}, docs/firestore-rules.md */
  const odf=app.querySelector("#optDiagFold"); if(odf) odf.onclick=()=>{ optDiagOpen=!optDiagOpen; if(optDiagOpen) webLeftAsk(); render(); };
  if(odf && !optDiagOpen){ for(let n=odf.nextElementSibling; n; n=n.nextElementSibling) n.classList.add("optdiagx"); }   // folded: hidden, but still in the page for the search   // v3.23: a button tap, not the search
  { const on=(id, fn)=>{ const b=app.querySelector(id); if(b) b.onclick=fn; };   // v3.96: Shopping › Tools
    on("#optCompare", ()=>{ cmpOpen=true; render(); }); on("#optSpend", ()=>{ spendOpen=true; spendM=""; render(); }); }
  app.querySelectorAll("[data-optact]").forEach(b=>b.onclick=()=>{ const k=b.dataset.optact;   // v3.23: the actions found by the Settings search 
    optQuery="";
    if(k==="rcpt"){ render(); rcPick(); }
    else if(k==="send"){ render(); shareListText(); }
    else if(k==="cardsgrid"){ cardShow=cardsGet().length ? { grid:true } : { add:true }; render(); }
    else if(k==="cardadd"){ if(cardsGet().length>=CARD_MAX){ showToast(tf("Up to {n} cards", { n:CARD_MAX })); return; } cardShow={ add:true }; render(); }
    else if(k==="aisle"){ amOpen=storeSel; amDraft=null; amRead=null; render(); }
    else if(k.indexOf("ten-")===0) tenOpen(k.slice(4));
    else render(); });
  const dbg=app.querySelector("#diagBg"); if(dbg) dbg.onclick=e=>{ if(e.target===dbg){ diagOpen=false; render(); } };
  const dcl=app.querySelector("#diagClose"); if(dcl) dcl.onclick=()=>{ diagOpen=false; render(); };
  const dpr=app.querySelector("#diagProbe"); if(dpr) dpr.oninput=()=>{ const o=app.querySelector("#diagProbeOut"); if(o) o.innerHTML=diagProbeHTML(dpr.value); };
  const dsb=app.querySelector("#diagSandbox"); if(dsb) dsb.onclick=openSandbox;
  app.querySelectorAll("[data-diag-list]").forEach(b=>b.onclick=()=>{ const code=b.dataset.diagList; if(code!==listCode){ switchList(code); } });  // keep diagnostics open, inspect the chosen list
  const drp=app.querySelector("#diagResetPredict"); if(drp) drp.onclick=(configured?resetPredictionsServer:resetPredictions);
  const diagKeepScroll=fn=>{ const sc=app.querySelector("#diagSheetEl"); const y=sc?sc.scrollTop:0; fn(); render(); const s2=app.querySelector("#diagSheetEl"); if(s2) s2.scrollTop=y; };
  const dpa=app.querySelector("#diagPredToggleAll"); if(dpa) dpa.onclick=()=>diagKeepScroll(()=>{ const keys=Object.keys(purch||{}); const allOpen=keys.length&&keys.every(k=>diagPredExpand.has(k)); if(allOpen) diagPredExpand.clear(); else keys.forEach(k=>diagPredExpand.add(k)); });
  app.querySelectorAll("[data-diag-sort]").forEach(el=>el.onclick=()=>diagKeepScroll(()=>{ diagPredSort=el.dataset.diagSort; }));
  app.querySelectorAll("[data-diag-pred]").forEach(el=>el.onclick=()=>diagKeepScroll(()=>{ const k=el.dataset.diagPred; if(diagPredExpand.has(k)) diagPredExpand.delete(k); else diagPredExpand.add(k); }));
  infoBubbles(); groupOptions();   // v1.77 item 3: last, so it folds markup that is already wired (v2.32: the (i)s first)
}
async function smartAdd(){
  const mi=document.getElementById("mainInput");
  return smartAddText(mi?mi.value:""); }
/* v2.57 item 6: the body of Smart add, for any text — the voice sheet's ✓ calls it too */
async function smartAddText(text){
  text=String(text||"").trim();
  if(!text) return;
  onbSet(o=>{ o.smart=1; });   // v3.33: the first-week guide's step 2
  const recipe=looksLikeRecipe(text);
  /* v2.58 (the household): the keyboard goes down when Smart add starts, so its suggestions can be seen */
  try{ const ae=document.activeElement; if(ae && ae.blur) ae.blur(); }catch(e){}
  smartOpen=true; smartLoading=true; smartStep=""; smartError=""; smartItems=[]; smartEdit=null; smartWOpen=null; smartCOpen=null; smartServings=null; smartTitle=""; smartFromPhoto=false; render();
  try{ const ae=document.activeElement; if(ae && ae.blur && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) ae.blur(); }catch(e){}   // a render that put the focus back
  return smartRequest(recipe?"/api/recipe":"/api/parse", {text}, recipe);
}
/* v2.56 item 7: a photo of a list (or a recipe) read by the recipe reader — the same resize and the same call as the Plan
   page's Photo import (planShrinkImage → /api/recipe {image}), landing in the Smart add review like a recipe. */
var smartStep = "";
var smartFromPhoto = false;
/* v3.64 (O's ask): where a review from the Plan adds its rows — "" is the open list, the first choice */
var smartTo = "";
function smartListChoices(){ if(view!=="plan") return [];
  const L = getLists(); if(L.length<2) return [];
  return [L.find(l=>l.code===listCode) || { code:listCode, name:state.name }].concat(L.filter(l=>l.code!==listCode)); }
/* v3.64: add a review's rows to another of your lists. The list opens (on its Shop page, so you see them arrive) and the rows go
   on once its record has arrived (or from this phone's copy of it) — never onto a list still empty because it has not loaded,
   which a save could then write back.
   A wait shows and ends: twelve seconds without the list, and it says so and adds nothing. Undo takes the adds back. */
function addToOtherList(code, rows){
  const nm = (getLists().find(l=>l.code===code)||{}).name || t("that list");
  let cached=false; try{ cached = !!localStorage.getItem("ml_cache_"+code); }catch(e){}   // a copy on this phone is a safe base, as for any edit before the first snapshot
  planPick=null; fillClose(); switchList(code); view="detail"; shopMode=false; render();
  showToast(tf("Adding to {x}…", { x:nm }));
  const t0 = Date.now();
  const tick = ()=>{ if(listCode!==code) return;   // they went to another list meanwhile
    const ready = !db || cached || (_docAny===code && (!(Array.isArray(state.parts) && state.parts.includes("items")) || _itemsSeen));
    if(!ready){ if(Date.now()-t0 < 12000){ setTimeout(tick, 250); return; }
      showToast(tf("Couldn't open {x} to add the items. Check your connection and try again.", { x:nm })); return; }
    const prev = snapState(); const n = smartPutRows(rows);
    save(); render(); if(n) showUndo(prev, n===1 ? tf("Added 1 item to {x}", { x:nm }) : tf("Added {n} items to {x}", { n, x:nm })); };
  setTimeout(tick, 0); }   // v2.57 item 3: the review came from a photo of a list — its header and its "nothing found" say so
function smartPhoto(){ missGet().catch(()=>{});
  photoFrom("Photo", file=>photoSort([file], { page:"shop", y:window.scrollY, list:smartRead, receipt:rcRead }, ()=>smartRead(file)), false, PHOTO_SUB); }
function smartRead(file){
    smartOpen=true; smartLoading=true; smartStep="Preparing the photo…"; smartError=""; smartItems=[]; smartEdit=null; smartWOpen=null; smartCOpen=null; smartServings=null; smartTitle=""; smartFromPhoto=true; render();
    planShrinkImage(file, 1400, 0.72)
      .then(img=>{ smartStep="Reading the photo…"; render();
        /* v2.56: every wait ends — 75 s at most (the function's own limit is 60 s) */
        return Promise.race([smartRequest("/api/recipe", { image:img, kind:"list" }, true),
          new Promise(r=>setTimeout(()=>{ if(smartLoading && smartStep){ smartLoading=false; smartStep=""; smartError="Reading the photo took too long. Try again, or type the list."; render(); } r(); }, 75000))]); })
      .catch(()=>{ smartLoading=false; smartStep=""; smartError="Couldn't open that photo."; render(); }); }
/* what the reader answered, as rows of the review (Smart add and Talk) */
function smartRows(raw){
  const allowed=catList().map(c=>c.id);
  return raw.map(it=>{ const nm0=String(it&&it.name||"").trim(), ai=String(it&&it.category||"others"), mapped=newCat(ai, nm0);
    const q=(Number.isFinite(+(it&&it.qty))&&+it.qty>=1)?Math.min(999,Math.round(+it.qty)):1;
    const w=(it&&typeof it.weight==="string")?pickAmt(it.weight, unitsMode()).slice(0,16):"";
    const nt=(it&&typeof it.note==="string")?it.note.replace(/[\r\n]+/g," ").trim().slice(0,140):"";   // v2.70: what tells it apart
    return {
      name:nm0, note:nt,
      qty:q, baseQty:q, sub:"", sel:true,
      category:allowed.includes(mapped) ? mapped : (allowed.includes(ai) ? ai : "others"),   // v2.67: the AI speaks the nine
      weight:w, baseWeight:w,
    }; }).filter(it=>it.name); }
async function smartRequest(path, payload, recipe){
  let res, data;
  try{
    res=await apiFetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
  }catch(e){ res=null; }
  smartStep="";
  if(!res){
    smartLoading=false; smartError="Couldn't reach Smart add. Check your connection — you can still type items normally."; render(); return;
  }
  if(res.status===500){
    smartLoading=false; smartError="Smart add isn't set up yet. Add a GEMINI_API_KEY (or GROQ_API_KEY) in Vercel (see docs/ai-setup.md). You can still type items normally."; render(); return;
  }
  if(!res.ok){
    /* v1.91: Smart add read no code off the failure, so when Groq retired the model in August it spent
       three weeks telling people to rephrase — the one thing that could not possibly have helped. The
       server names what went wrong; say it. */
    smartLoading=false;
    let ecode=""; try{ ecode=((await res.json())||{}).code||""; }catch(e){}
    /* v1.93: an overloaded model and a spent daily quota are not the input's fault either — telling
       someone to rephrase while a queue clears is the same mistake in a smaller hat. */
    smartError = ecode==="signin" ? "This phone isn't signed in yet. Check your connection and try again."
      : ecode==="appcheck" ? "The app couldn't prove it's the real app. Close it completely and open it again."
      : ecode==="model"
      ? "Smart add's model is no longer available — set GEMINI_MODEL (or GROQ_MODEL) in Vercel (see docs/ai-setup.md). You can still type items normally."
      : ecode==="busy"
        ? "The model is busy right now — give it a moment and try again. You can still type items normally."
        : ecode==="quota"
          ? "Today's free quota for this model is used up. It resets tomorrow, or set GEMINI_MODEL in Vercel to a model with more headroom (see docs/ai-setup.md). You can still type items normally."
          : "Couldn't read that — try rephrasing, or just type your items.";
    render(); return;
  }
  try{ data=await res.json(); }catch(e){ data=null; }
  const raw=(data&&Array.isArray(data.items))?data.items:null;
  if(!raw){ smartLoading=false; smartError="Couldn't read that — try rephrasing, or just type your items."; render(); return; }
  smartItems=smartRows(raw);
  if(recipe){ const src=(data&&+data.servings>=1)?Math.round(+data.servings):4;
    smartServings={ src, target:src, title:(data&&data.title)?String(data.title).slice(0,80):"" }; }
  smartTitle = smartServings ? (smartServings.title||"") : "";
  smartLoading=false;
  if(!smartItems.length && smartFromPhoto){ smartError=t("Nothing to buy found in that photo — try a closer photo of the list or the products."); }
  else if(!smartItems.length){ smartError=recipe?"No ingredients found — try pasting the full recipe.":"Nothing to add from that — try adding more detail, or type your items."; }
  render();
}
/* B8 hidden AI diagnostics — long-press the version number to inspect the
   on-device learning (read-only): categorisation/sort tester, learned shop
   order per store, restock cadence. Plus a throwaway sandbox list. */
function diagItemInfo(name, cat, known){
  const c=CAT(cat)||{};
  const subId = cat==="meat" ? meatSub(name) : ((known&&known.sub)||"");     // `sub` on items is a subcategory id, not its label
  const subObj = subId ? ((c.subs||[]).find(s=>s.id===subId)) : null;
  const sub = subObj ? (subObj.label||"") : (cat==="meat" ? subId : "");     // resolve id → label; hide stale/unknown custom-sub ids
  const it={name,cat};
  const st=activeStore();
  return `<div style="line-height:1.75">
    <div>${t("Category:")} <b style="color:${c.color||'var(--ink)'}">${esc(c.emoji||'')} ${esc(catLabel(c)||cat)}</b> <span style="color:var(--muted2)">(${known?t('remembered'):t('guessed')})</span></div>
    ${cat==="meat"?`<div>${t("Meat group:")} <b>${esc(sub||subId)}</b></div>`:(sub?`<div>${t("Subcategory:")} <b>${esc(sub)}</b></div>`:"")}
    <div>${t("Aisle rank")}${st?` @ ${esc(st.name)}`:` <span style="color:var(--muted2)">${t("(category order)")}</span>`}: <b>${aisleRank(it)}</b></div>
    <div>${t("AI rank:")} <b>${aiRank(it)}</b>${aiSortOK()?"":` <span style="color:var(--muted2)">${t("— AI off at Home/Other")}</span>`}</div>
  </div>`;
}
function diagProbeHTML(raw){
  const name=(raw||"").trim();
  if(!name) return `<span style="color:var(--muted2)">${t("Type an item above to see how it's filed and where it sorts.")}</span>`;
  const known=knownEntry(name);
  const cat=(known&&known.cat)||guessCat(name)||"others";
  return diagItemInfo(name, cat, known);
}
function diagAIHTML(){
  const keys=[...new Set([...Object.keys(aiItems||{}), ...Object.keys(aiOrder||{})])];
  if(!keys.length) return `<span style="color:var(--muted2)">${t("No AI order learned yet — check items off in shop mode at a store.")}</span>`;
  return keys.map(k=>{ const nm=(storeById(k)||{}).name||k;
    const im=aiItems[k]||{}; const items=Object.keys(im).sort((a,b)=>im[a]-im[b]).map(ik=>esc(cap(ik.split("|")[0])));
    const catSeq=aiSeq(aiOrder,k).map(x=>esc(catLabel(CAT(x))||x)).join(" → ")||"—";
    return `<div style="margin:9px 0"><b>${esc(nm)}</b>
      <div style="color:var(--muted2);font-size:11px;margin-top:2px">${t("Item route (learned check order)")}</div>
      <div style="color:var(--muted)">${items.length?items.join(" → "):"—"}</div>
      <div style="color:var(--muted2);font-size:11px;margin-top:4px">${t("Categories")}</div>
      <div style="color:var(--muted)">${catSeq}</div></div>`; }).join("");
}
function diagPredictHTML(){
  const keys=Object.keys(purch||{});
  if(!keys.length) return `<span style="color:var(--muted2)">${t("No purchase history yet — clear checked items to log a shop.")}</span>`;
  const rows=keys.map(k=>{ const r=purch[k]; const cad=cadenceOf(r); const days=cad?Math.round(cad/DAY_MS):0;
    const last=(r.ts&&r.ts.length)?r.ts[r.ts.length-1]:0; const ago=last?Math.round((Date.now()-last)/DAY_MS):null;
    return {key:k,name:r.name,cat:r.cat,days,ago,buys:(r.ts||[]).length}; });
  rows.sort((a,b)=>{                                                    // unknown cadence (days 0) always sinks to the bottom of cadence sorts
    if(diagPredSort==="short"||diagPredSort==="long"){ const au=!a.days,bu=!b.days; if(au!==bu) return au?1:-1;
      if(a.days!==b.days) return diagPredSort==="short"? a.days-b.days : b.days-a.days; return a.name.localeCompare(b.name); }
    return a.name.localeCompare(b.name);                               // "az" (default)
  });
  const allOpen=rows.every(r=>diagPredExpand.has(r.key));
  const sortBtn=(m,lbl)=>`<button data-diag-sort="${m}" style="background:${diagPredSort===m?'var(--accent)':'transparent'};color:${diagPredSort===m?'#fff':'var(--muted)'};border:1px solid var(--line);border-radius:999px;font-size:11px;font-weight:700;padding:3px 9px;cursor:pointer">${lbl}</button>`;
  const controls=`<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
    <span style="font-size:11px;color:var(--muted2)">${t("Sort")}</span>${sortBtn("az","A–Z")}${sortBtn("short",t("Short"))}${sortBtn("long",t("Long"))}
    <button id="diagPredToggleAll" style="margin-left:auto;background:none;border:none;color:var(--accent-tx);font-weight:700;font-size:12px;cursor:pointer;padding:2px 2px">${allOpen?t("Collapse all"):t("Expand all")}</button></div>`;
  return controls + rows.map(r=>{ const open=diagPredExpand.has(r.key);
    return `<div data-diag-pred="${esc(r.key)}" style="padding:5px 0;border-bottom:1px solid var(--line);cursor:pointer">
      <div style="display:flex;justify-content:space-between;gap:8px">
        <span>${open?"▾ ":"▸ "}${esc(cap(r.name))}</span>
        <span style="color:var(--muted);white-space:nowrap">${r.days?tf("~{n}d", { n:r.days }):(r.buys===1?t("1 buy"):tf("{n} buys", { n:r.buys }))}${r.ago!=null?` · ${tf("{n}d ago", { n:r.ago })}`:""}</span></div>
      ${open?`<div style="margin-top:6px;padding:8px 10px;background:var(--card);border-radius:10px;font-size:13px">${diagItemInfo(r.name, r.cat, knownEntry(r.name))}</div>`:""}
    </div>`; }).join("");
}
function diagStoreHTML(){
  const n=(state.buyAgain||[]).length; const pct=BA_CAP?Math.round(n/BA_CAP*100):0;
  return `<div>${t("Saved items:")} <b>${n}</b> ${tf("of {n}", { n:BA_CAP })} <span style="color:var(--muted2)">${tf("({n}% full)", { n:pct })}</span></div>
    <div style="height:6px;border-radius:3px;background:var(--line);margin-top:6px;overflow:hidden"><div style="height:100%;width:${Math.min(100,pct)}%;background:var(--accent)"></div></div>
    <div style="font-size:11px;color:var(--muted2);margin-top:6px;line-height:1.5">${t("Shared Buy-again items across the household.")} ${n>=BA_CAP?t("Cap reached — oldest items drop off first."):tf("Room for {n} more.", { n:BA_CAP-n })}</div>`;
}
function openSandbox(){ const code="sbx-"+(((me||"me").toLowerCase().replace(/[^a-z0-9]/g,"")||"me").slice(0,6));
  rememberList(code,"Sandbox"); diagOpen=false; optOpen=false; switchList(code); }
function diagSheet(){ const hd=x=>`<div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:16px 0 6px">${t(x)}</div>`;
  return `<div class="sheet-bg" id="diagBg"><div class="sheet" id="diagSheetEl" style="max-height:84vh;overflow:auto">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
      <div class="disp" style="font-weight:800;font-size:17px">${FLASK_SVG(16)} ${t("AI diagnostics")}</div>
      <button id="diagClose" class="iconbtn" aria-label="${t("Close")}">✕</button></div>
    <div style="font-size:11px;color:var(--muted2)">${t("Read-only")} · ${esc(APP_VERSION)}</div>
    ${(()=>{ const ls=getLists(); return ls.length>1 ? `${hd("List")}<div class="storegrid">${ls.map(l=>`<button data-diag-list="${esc(l.code)}" class="storechip ${l.code===listCode?'on':''}">${esc(l.name||l.code)}</button>`).join("")}</div><div style="font-size:11px;color:var(--muted2);margin-top:6px">${t("Inspecting this list's items, categories &amp; buy-again. Learned shop order is per-device; restock history is shared with everyone on this list.")}</div>` : ""; })()}
    ${hd("Entry tester")}
    <input id="diagProbe" placeholder="${t("Type an item…")}" autocomplete="off" autocapitalize="none" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text);font-size:14px" />
    <div id="diagProbeOut" style="margin-top:8px;font-size:13px">${diagProbeHTML("")}</div>
    ${hd("Buy-again storage")}<div style="font-size:13px">${diagStoreHTML()}</div>
    ${hd("AI shop order — per store")}<div style="font-size:13px">${diagAIHTML()}</div>
    ${hd("Restock cadence")}
    <div style="font-size:11.5px;color:var(--muted2);margin:-2px 2px 9px;line-height:1.65">
      ${t("Each row reads <b>cadence · last bought</b>.")}<br>
      <b>${tf("~{n}d", { n:5 })}</b> — ${t("estimated restock interval: the typical gap between your buys (median of your last purchases). Needs 2+ buys to estimate.")}<br>
      <b>${tf("{n} buys", { n:3 })}</b> — ${t("shown <i>instead</i> of an interval when there's too little history yet (fewer than 2 buys to compare).")}<br>
      <b>· ${tf("{n}d ago", { n:3 })}</b> — ${t("days since you last bought it.")}<br>
      ${t("An item is suggested to restock once “days ago” reaches about its interval (≈85%), on your reminder day (Settings › Shopping).")}
    </div>
    <div style="font-size:13px">${diagPredictHTML()}</div>
    ${Object.keys(purch||{}).length ? `<button class="optaction" id="diagResetPredict" style="margin-top:10px">♻︎ ${t("Reset restock history")}${configured?' — '+t('everyone on this list'):''}</button>` : ""}
    <button class="optaction" id="diagSandbox" style="margin-top:16px">${FLASK_SVG(16)} ${t("Open a sandbox list")}</button>
    <div style="font-size:11px;color:var(--muted2);margin-top:8px;line-height:1.5">${t("A separate throwaway list to test entry, sorting &amp; predictions without touching your real list. Delete it anytime from Lists (press &amp; hold).")}</div>
  </div></div>`;
}
let histView = null;   // v1.51: which list the History section is showing; null = the one you are in
/* v1.52: the history is grouped into collapsible periods. `histOpen` is deliberately in-memory rather
   than persisted — "collapse automatically" means every visit starts folded up, so a long log is a
   short list of periods you open one at a time instead of a wall of rows. */
let histGroup = localStorage.getItem("ml_histgroup") || "day";   // day | week | month
let histOpen = new Set();
function setHistGroup(g){ histGroup=g; try{ localStorage.setItem("ml_histgroup", g); }catch(e){} histOpen=new Set(); render(); }
/* The period a timestamp belongs to, as a stable key plus the label to show. Weeks start on Monday
   (getDay() is Sunday-based, hence the +6)/7 shuffle). */
function histPeriod(ts){
  const d=new Date(ts||0);
  if(histGroup==="month") return { k:d.getFullYear()+"-"+d.getMonth(),
    label:d.toLocaleDateString(dateLoc(),{month:"long",year:"numeric"}) };
  if(histGroup==="week"){
    const m=new Date(d.getFullYear(),d.getMonth(),d.getDate());
    m.setDate(m.getDate() - ((m.getDay()+6)%7));
    return { k:"w"+m.getFullYear()+"-"+m.getMonth()+"-"+m.getDate(),
      label:tf("Week of {x}", { x:m.toLocaleDateString(dateLoc(),{day:"numeric",month:"short"}) }) };
  }
  return { k:d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate(),
    label:d.toLocaleDateString(dateLoc(),{weekday:"short",day:"numeric",month:"short"}) };
}
/* v3.74: the app's own Market, the last of the five looks v3.47 offered: what "Reset look" gives on a list with no ★ style */
const MARKET_LOOK = { ml_theme:"light", ml_wall:"", ml_fill:"accent", ml_fill_v141:"1", ml_accent:"orange", ml_tilerad:"12", ml_gapx:"8", ml_gapy:"8", ml_caton:"1", ml_catemoji:"1", ml_itememoji:"1" };
/* v1.62 item 4: "record all settings" — an explicit include list kept missing whatever was added
   last, which is exactly what the user hit. The definition is inverted: a slot captures every ml_*
   key EXCEPT the ones that are data, identity or per-session state. Anything new is therefore
   captured by default, and the only thing to maintain is the short list of what a look must not
   carry with it.
   v1.63 item 3: `ml_app` (unanchored) covers every slot key at once — ml_appslots, ml_appsel,
   ml_appstart, ml_appdef, ml_appmig163 — so restoring a look can never rearrange the slots or re-arm
   the migration. The learning and data keys are matched by PREFIX, not anchored: loadLearn stores
   them per list as `ml_purch_<code>`, `ml_aiorder_<code>` and so on, so an anchored `ml_purch$` matched
   nothing that actually exists and every list's purchase history was being deleted. They (ml_purch*,
   ml_ai*, ml_predict*, ml_store*,
   ml_lastview) are listed because applyStoredAppearance DELETES everything it does not exclude, and
   since v1.63 that clear runs at every launch: a look must never take your history, your stores or
   your learned route with it. Keep this in step with APP_EXCLUDE_BOOT at the top of the module. */
const APP_EXCLUDE = /^(ml_cache_|ml_collapse_|ml_hist_|ml_ai|ml_predict|ml_purch|ml_store|ml_atstore|ml_merge_|ml_lists$|ml_webcount$|ml_lastlist$|ml_lastview[23t]?$|ml_home$|ml_homedirty$|ml_me$|ml_shop$|ml_kbh$|ml_app|ml_numdef$|ml_units$|ml_optcoll$|ml_mealslots$|ml_stepamt$|ml_cookfor$|ml_recopen$|ml_recsort$|ml_ingsort$|ml_rcptday$|ml_rptday$|ml_crashday$|ml_dbwin$|ml_installhint$|ml_snap_|ml_wakelock$|ml_rcptnudge$|ml_rcptask$|ml_tenhide$|ml_cmphide$|ml_sayshop$|ml_lookseen$|ml_aisleday$|ml_cards$|ml_lastcart$|ml_cardnudge$|ml_cardask$|ml_stucklog$|ml_cardview$|ml_signinemail$|ml_lang$|ml_sharepx$|ml_onb$|ml_gonelists$|ml_micdenied$|ml_nosmall$|ml_lastoutside$|ml_siriSmart$|ml_prefsseen$|ml_nocard$|ml_notesg$|ml_regnow$|ml_ideas$|ml_ideashide$|ml_feed$|ml_tester$|ml_locpick$|ml_lookall$|ml_mystyle$|ml_mystyles$|ml_myown$|ml_noextras$|ml_stylelib$|ml_jk_|ml_ki_|ml_srvbak_|ml_fly$|ml_fillrules$|ml_sites$|ml_recby$|ml_talkrec$|ml_rectry$|ml_trip$|ml_soc|ml_addside$|ml_addorder[23]?$|ml_addlast[23]?$|ml_addslid$|ml_addfront[23]?$|ml_sorts$|ml_sound$|ml_smart$|ml_useloc$|ml_histgroup$)/;
function appearanceSnapshot(){ const o={};
  for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i);
    if(k && k.indexOf("ml_")===0 && !APP_EXCLUDE.test(k)) o[k]=localStorage.getItem(k); }
  return o; }
/* Restoring reloads rather than reassigning. Roughly twenty module-level `let`s are read once at boot
   from these keys (theme, wall, accent, fill, catOn, densities, displays …); writing the storage and
   hand-patching each global is the kind of list that silently falls out of step the next time a
   setting is added. The boot path already rebuilds all of it from localStorage in a few milliseconds,
   so let it. */
/* v1.62 item 4: the clear uses the same exclusion rule as the snapshot, so what a look replaces and
   what it captures can never drift apart. */
function applyStoredAppearance(o){
  const kill=[]; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i);
    if(k && k.indexOf("ml_")===0 && !APP_EXCLUDE.test(k)) kill.push(k); }
  kill.forEach(k=>{ try{ localStorage.removeItem(k); }catch(e){} });
  if(o) Object.keys(o).forEach(k=>{ if(k!=="__preset" && !APP_EXCLUDE.test(k)){ try{ localStorage.setItem(k, o[k]); }catch(e){} } });
  try{ reloadHere(); }catch(e){ render(); }   // v3.74: back to the Settings page it was tapped on
}
/* the Advanced look page (v3.26): its sections' markup and its handlers lives in js/lookpage.js (moved by .claude/tools/lookmove.js); this is the app's side it reaches through,
   and the point of start-up where its code used to run */
const LOOKPAGE_APP = { get tabOrdHTML(){ return tabOrdHTML; }, get addColsHTML(){ return addColsHTML; }, get addOrdHTML(){ return addOrdHTML; }, get addPlaceHTML(){ return addPlaceHTML; }, get _colorPicking(){ return _colorPicking; }, set _colorPicking(v){ _colorPicking = v; }, get app(){ return app; }, get catIcon(){ return catIcon; }, get catLabel(){ return catLabel; }, get catList(){ return catList; }, get colorPeek(){ return colorPeek; }, get endColorPick(){ return endColorPick; }, get esc(){ return esc; }, get iconStyle(){ return iconStyle; }, get render(){ return render; }, get setTransSpd(){ return setTransSpd; }, get t(){ return t; }, get tf(){ return tf; }, get transSpd(){ return transSpd; } };
lookpageBoot(LOOKPAGE_APP);
function optionsBody(){
  const row=(label,control)=>`<div class="optrow"><span class="optlabel">${label}</span><span class="optctrl">${control}</span></div>`;
  const rowNL=(label,control,ttl)=>`<div class="optrow optnl${ttl?" optttl":""}"><span class="optlabel">${label}</span><span class="optctrl">${control}</span></div>`;   // v1.29 no dividing line
  /* v1.54 item 1: one stepper, driven by the NUMOPT table so the label, bounds and units all come
     from a single place. */
  const numCtl=k=>`<div class="seg"><button data-opt-num="${k}" data-opt-delta="${NUMOPT[k].inv?1:-1}" aria-label="${t("Less")}">−</button><span class="numval">${numShown(k)}</span><button data-opt-num="${k}" data-opt-delta="${NUMOPT[k].inv?-1:1}" aria-label="${t("More")}">+</button></div>`;
  const numCell=k=>`<div class="numcell"><span>${t(NUMOPT[k].label)}</span>${numCtl(k)}</div>`;
  /* v1.57 item 2: one layout for every colour picker, so Auto, the steps and the swatches land in the same
     places on every row. Ten swatches cannot fit beside a label at 390px — what makes the rows look
     aligned is that they all WRAP the same way, which a fixed grid guarantees and a flex row does not. */
  /* v1.75 item 1: the Calm switch that used to sit in every row is gone; its place in the grid is
     taken by the Darker/Lighter pair, which now renders on every row including Auto. `ck` is the
     SHADE_KEYS name of the row — the key the level is stored under. */
  const colRow=(label, attr, cur, ck, opts)=>{
    const o=opts||{};
    const pal=o.pal||ACCENTS;
    const sw=k=>`<button data-${attr}="${k}" class="colsw ${cur===k?'on':''}" style="background:${pal[k]}" aria-label="${k}" title="${k}"></button>`;
    return `<div class="optrow optnl optrow-col"><span class="optlabel">${label}</span><div class="colgrid">
      <button data-${attr}="auto" class="colbtn2 colspan3 ${cur==='auto'?'on':''}">${t("Auto")}</button>`
      + `${o.page?`<button data-${attr}="page" class="colsw colsw-page ${cur==='page'?'on':''}" aria-label="${t("Page")}" title="${t("Match the page background")}"></button>`:""}`
      + `${(()=>{ const isHex = typeof cur==="string" && cur.charAt(0)==="#";
            return `<label class="colsw colcustom ${isHex?'on':''}" title="${t("Any colour")}"`
              + ` style="${isHex?`background:${cur}`:''}">`
              + `<input type="color" data-opt-custom="${attr}" value="${isHex?cur:'#888888'}" aria-label="${t("Custom colour")}"></label>`; })()}`
      + `${(()=>{
            /* v1.75 item 1: the step is the row's only control on Auto, so it has to render there too.
               With a colour to step from it still COMMITS a hex, exactly as v1.72 shipped it — the
               value is real and the button previews it. On Auto there is no one colour (the theme or
               the category decides, and each category is different), so there is nothing honest to
               preview: the step is stored as a level instead and the chip stays plain, with the count
               shown once it is off zero so the row says how far it has been moved. */
            const lv=shadeOn[ck]||0;
            if(cur==='auto'){
              /* v3.83: where Auto means "no colour of its own" there is nothing to make darker or lighter, and the two buttons did nothing */
              if(/^(cathdbg|cathdbrd|reghd|epill|lk_)/.test(ck) || (/^u?tilebg$/.test(ck) && fillMode()!=="full")) return "";
              const step=(d,lbl)=>`<button data-opt-shade="${ck}|${d}" class="colbtn2 colspan3 colstep`
                + `${(d<0?lv<0:lv>0)?' on':''}" aria-label="${lbl}" title="${lbl}"`
                + `${(d<0?lv<=-SHADE_MAX:lv>=SHADE_MAX)?' disabled':''}>${lbl}${(d<0?lv<0:lv>0)?' '+Math.abs(lv):''}</button>`;
              return step(-1,t("Darker"))+step(1,t("Lighter"));
            }
            const base = pickHex(cur, pal);
            if(!base || base.charAt(0)!=='#') return "";
            const lo = shadeHex(base,-1), hi = shadeHex(base,1);
            /* v1.73: labelled, not just coloured. Two bare circles among eleven palette circles read
               as two more palette colours; the words say what they do. They still wear the colour
               they would produce, with the label in whatever contrasts with it, so the button is its
               own preview — onAccent already answers "black or white on this?". */
            const chip=(v,lbl)=> (!v || v.toLowerCase()===base.toLowerCase()) ? ""
              : `<button data-${attr}="${v}" class="colbtn2 colspan3 colstep" aria-label="${lbl}" title="${lbl}"`
                + ` style="background:${v};border-color:${v};color:${onAccent(v)}">${lbl}</button>`;
            return chip(lo,t("Darker")) + chip(hi,t("Lighter")); })()}`
      + `${Object.keys(pal).map(sw).join("")}</div></div>`;
  };
  /* v1.80: a colour row for a tile of your own. Deliberately NOT a parameter on colRow above: that one
     is load-bearing for sixteen fixed rows whose attribute names and SHADE_KEYS entries are fixed
     strings, and a user tile has neither — its colour and its step live on the tile object, keyed by
     id. Generalising colRow to take both shapes would put all sixteen at risk for the one row that is
     not like them, so this emits the SAME classes and looks identical while carrying its own
     attributes. */
  const tileColRow=(tl)=>{
    const pal=ACCENTS, cur=tl.col, lv=parseInt(tl.shade,10)||0;
    const sw=k=>`<button data-tile-col="${tl.id}|${k}" class="colsw ${cur===k?'on':''}" style="background:${pal[k]}" aria-label="${k}" title="${k}"></button>`;
    const isHex = typeof cur==="string" && cur.charAt(0)==="#";
    const step=(d,lbl)=>`<button data-tile-shade="${tl.id}|${d}" class="colbtn2 colspan3 colstep`
      + `${(d<0?lv<0:lv>0)?' on':''}" aria-label="${lbl}" title="${lbl}"`
      + `${(d<0?lv<=-SHADE_MAX:lv>=SHADE_MAX)?' disabled':''}>${lbl}${(d<0?lv<0:lv>0)?' '+Math.abs(lv):''}</button>`;
    return `<div class="optrow optnl optrow-col"><span class="optlabel">${t("Colour")}</span><div class="colgrid">
      <button data-tile-col="${tl.id}|auto" class="colbtn2 colspan3 ${cur==='auto'?'on':''}">${t("Auto")}</button>`
      + `<label class="colsw colcustom ${isHex?'on':''}" title="${t("Any colour")}" style="${isHex?`background:${cur}`:''}">`
      + `<input type="color" data-tile-custom="${tl.id}" value="${isHex?cur:'#888888'}" aria-label="${t("Custom colour")}"></label>`
      + step(-1,t("Darker")) + step(1,t("Lighter"))
      + `${Object.keys(pal).map(sw).join("")}</div></div>`;
  };
  const subhead=(x,find)=>`<div class="optsub"${find ? ` data-find="${t(find)}"` : ""}>${t(x)}</div>`, yd=x=>`<div class="optsub" data-find="${t("Your data")}">${t(x)}</div>`;
  /* v1.12 grouped settings; v1.29 the HR variant.
     v1.77 item 3: a section header is a button now, and the rows under it are folded into a body by
     groupOptions() after the render. Settings is sixteen colour rows long since v1.76 — an index you
     can close is the difference between a panel and a wall. */
  /* v1.79 item 4: the two helpers emit the same header now — the rule is on .optsect itself and the
     first header suppresses it in CSS. Both names stay because they are called from many places. */
  const sectHR=h=>`<button class="optsect" data-sect="${esc(h)}">${OPT_SECT_IC[h]?optIc(OPT_SECT_IC[h]()):""}<span class="optsname">${t(h)}</span><span class="optcaret" aria-hidden="true"></span></button>`;
  const sect=sectHR;
  return `
    ${view!=="lists" ? `<div class="optsearch${optQuery?' has':''}"><span class="optsearch-ic" aria-hidden="true">${SEARCH_SVG}</span><input id="optSearch" type="search" placeholder="${t("Search settings")}" aria-label="${t("Search settings")}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(optQuery)}"><button id="optSearchClear" type="button" aria-label="Clear search">×</button></div>
    <p class="optnone" id="optNoMatch" role="status" hidden></p>
    ${/* v3.23: the actions that left Settings (they are in the top bar and its sheets) — hidden, shown by filterOptions when the search matches their label */""}<div class="optacts" id="optActs">${(()=>{ const a=[["rcpt",t("Read receipt")],["send",t("Send what's to buy to another app")],["cardsgrid",t("Show all cards")],["cardadd",t("Add a membership card")]];
      Object.keys(CHAINS).forEach(k=>{ const c=memb()[k]; if(c && c.on) a.push(["ten-"+k, tf("{x} stock-up list for {m}", { x:esc(CHAINS[k].short), m:esc(monthName(periodOf(new Date(), c.day))) })]); });
      if(isRealStore(storeSel)) a.push(["aisle", tf("Aisle map for {x}", { x:esc((storeById(storeSel)||{}).name||t("this shop")) })]);
      return a.map(([k,l])=>`<button class="optaction" data-optact="${k}" hidden>→ ${l}</button>`).join(""); })()}</div>` : ""}
    ${/* v3.49: the Advanced look page's area picker — one area at a time */""}${(setLook && hasExtra("look")) ? `<div class="optrow optnl lkarea" data-layer="look"><div class="seg segfull lkareaseg">${LOOK_PAGES[tileLook()?"tile":"app"].map(([k,l])=>`<button data-lk-area="${k}" class="${lookArea===k?'on':''}">${t(l)}</button>`).join("")}</div></div>` : ""}
    ${/* the styles, one tap from the gear (O: "I just want a shortcut for the style"): the same chips as in Look, which has the rest. A search shows Look's */""}${(h => h && me ? `<div class="optstytop" data-layer="main"><span class="optlabel">${t("Styles")}</span>${h}</div>` : "")(styleChipsHTML())}
    ${sect("Look")}${/* v3.23: Appearance and Tiles in one section; the Advanced look button last */""}
    ${/* v3.74 (the household): the styles first, then the theme with the wallpaper and the text size, then the tiles (v3.92; they were in Shopping), then Advanced look and Advanced tile look */""}
    ${me ? `${rowNL(t("Style"), `${styleChipsHTML() || `<div class="stylechips"><span class="hint">${t("No styles yet.")}</span></div>`}<button class="optaction" id="styleReset">${t("Reset look")}</button>`, 1).replace("<div ", `<div data-find="${t("Manage styles")} ${t("Make default")} ${t("Save as a new style")} ${t("Update with Your own")} ${t("Delete")}" `)}<div class="opthint">${t("Tap a style to use it on this phone, and tap it again for its menu. ★ is the default: every phone that has not picked another style, or changed its own look, uses it. A look you change by hand keeps itself as “Your own”, and its menu saves it as a style for everyone on the list. Reset look goes back to ★ and keeps “Your own”.")}</div>` : ""}${/* v3.44; v3.46: for everyone; v3.74: all there is to do with styles, on Look */""}
    <i class="optgap"></i>${rowNL(t("Theme"), `<div class="seg segfull" style="flex-wrap:wrap">${
      [{k:"light",label:"Light",bg:"#F6F2E7",br:"#DAD3C0",dot:"#D2542B"},
       {k:"dark", label:"Dark", bg:"#141C18",br:"#33433B",dot:"#E2502C"}]
      .map(th=>{ const w=themeSwatch(th.k); return w ? Object.assign({}, th, { bg:w.tc, br:w.br, dot:w.dot }) : th; })   // v4.12: in a palette, its own two
      .map(th=>`<button data-opt-theme="${th.k}" class="themebtn ${theme===th.k?'on':''}"><span class="themesw" style="background:${th.bg};border-color:${th.br}"><i style="background:${accentHex()||th.dot}"></i></span>${t(th.label)}</button>`).join("")
    }</div>`, 1)}
    ${/* v1.57 item 2: no rule after Wallpaper in either case. Theme, Wallpaper and Text size are the
          three controls that change the whole page at once, so they read as one group and nothing
          separates them — including when there is no wallpaper and Text size follows directly. */""}
    ${rowNL(t("Wallpaper"), `<div class="wallrow">${[{v:"",label:t("None")},{v:"wall-4"},{v:"wall-1"},{v:"wall-2"},{v:"wall-3"},...(WALL_TINTS[wall] ? [{v:wall}] : [])]   /* v3.74 (the household): one line, the purple after None; pink, yellow, grey and blue are offered no more, but a phone (or a style) that wears one keeps it, and it shows here until another is picked */
      .map(w=>`<button data-opt-wall="${w.v}" class="wallbtn ${wall===w.v?'on':''}" aria-label="${esc(w.label||w.v)}" style="${
        !w.v ? "" : (WALL_TINTS[w.v]
          ? `background-image:url('img/${TINT_BAND[w.v]}-${wallPos}.jpg'), ${WALL_TINTS[w.v]};background-blend-mode:luminosity, normal;background-position:center ${wallPos==='bottom'?'bottom':'top'}`
          : `background-image:url('img/${w.v}-${wallPos}.jpg');background-position:center ${wallPos==='bottom'?'bottom':'top'}`)
      }">${w.label||''}</button>`).join("")}${
      /* v1.71: the swatch previews the truth — the flat colour the page will actually be, not a ramp
         with a photo band over it that the page no longer paints. */
      (()=>{ const isHex = typeof wall==="string" && wall.charAt(0)==="#";
        return `<label class="wallbtn wallcustom ${isHex?'on':''}" title="${t("Any colour")}" style="${isHex
          ? `background-image:none;background-color:${wall}`
          : ''}"><input type="color" data-opt-wallcustom value="${isHex?wall:'#7BA05B'}" aria-label="${t("Custom wallpaper colour")}"></label>`; })()
      }</div>`)}
    ${/* v1.72: step a custom colour toward white or black (a shipped wallpaper is a photograph: there is no single value to step). v3.74: a row of its own, so the swatches stay on one line */""}${(()=>{
        if(!(typeof wall==="string" && wall.charAt(0)==="#")) return "";
        const chip=(v,lbl)=> (!v || v.toLowerCase()===wall.toLowerCase()) ? "" : `<button data-opt-wall="${v}" class="storechip wallstep" style="background:${v};color:${onAccent(v)}">${lbl}</button>`;
        return rowNL(t("Wallpaper colour"), `<div class="wallsteps">${chip(shadeHex(wall,-1),t("Darker"))}${chip(shadeHex(wall,1),t("Lighter"))}</div>`); })()}
    ${wall ? rowNL(t("Wallpaper items"), `<div class="seg"><button data-opt-wallpos="top" class="${wallPos==='top'?'on':''}">${t("Top")}</button><button data-opt-wallpos="bottom" class="${wallPos==='bottom'?'on':''}">${t("Bottom")}</button></div>`) : ""}
    ${/* v1.57 item 2: Text size sits with the wallpaper and the theme — the three things that change
          the whole page at once — and with no rule between them, because they are one group. */""}
    ${rowNL(t("Text size"), `<div class="seg"><button id="optZoomMinus">−</button><span style="min-width:46px;display:flex;align-items:center;justify-content:center;font-weight:800">${Math.round(dens()*100)}%</span><button id="optZoomPlus">+</button></div>`)}
    <i class="optgap"></i>${/* v3.92 (O: "move the tile settings into looks, and have a toggle allowing different look for plan and shop"): the tiles are here, from Shopping. Off: one row for both; on: a row each */""}${subhead("Tiles")}
    ${(() => { const looks = (attr, now, grouped) => '<div class="seg segfull seg4 seg5 seglook">' + QUICK_LOOKS.map(q => `<button ${attr}="${q.id}" class="${now===q.id?'on':''}" aria-label="${t(q.label)}">${lookPic(q.id, grouped)}<span>${t(q.short)}</span></button>`).join("") + '</div>', two = looksApart();
      const how = `<div class="opthint">${t("Sets how many tiles sit across: List (one per row), Simple (2), Comfortable (3), Compact (4), Variable (each as wide as its words). Colours and everything else stay as they are — Advanced tile look, below, has every detail.")}</div>`;
      return `${rowNL(t("Different look for Recipes and Shop"), `<div class="seg optsw"><button data-opt-apart="1" class="${two?'on':''}">${t("On")}</button><button data-opt-apart="0" class="${!two?'on':''}">${t("Off")}</button></div>`)}
    <div class="opthint">${t("On: the items on Shop and the recipes each have their own layout. Off: one layout for both.")}</div>
    ${rowNL(two ? t("Items on Shop") : t("Items and recipes"), looks("data-opt-qlook", quickLookNow(), catOn), 1)}
    ${how}${two ? rowNL(t("Recipes"), looks("data-opt-rlook", recipeLookNow(), false), 1) : ""}`; })()}
    ${rowNL(t("Regulars on Shop"), regSeg("data-opt-reglay", REG_LAY, regLay()), 1)}
    <div class="opthint">${t("Your regulars and More groceries, at the end of Shop. Variable: each as wide as its words.")}</div>
    ${rowNL(t("Category buttons"), regSeg("data-opt-regcat", REG_CAT, regCat()), 1)}
    <div class="opthint">${t("Drawing and name: every category in view, and one tap shows only that one. One row: names that slide sideways. Headings: all of them, under their names. Shelves: folded, one opens at a time.")}</div>
    ${rowNL(t("Tile style"), regSeg("data-opt-tilesty", TILE_STY, tileSty()), 1)}
    <div class="opthint">${t("Each its own: your list as Advanced tile look has it, and a regular takes its colour once it’s on your list. Colour or Soft: the same for the list, your regulars and More groceries.")}</div>
    ${/* v3.35 (the household): Group by category right under Quick look; Tiles across and the Preview are gone (the looks set and show them) */""}${view!=="lists" ? `
    ${rowNL(t("Group by category"), `<div class="seg optsw"><button data-opt-caton="1" class="${catOn?'on':''}">${t("On")}</button><button data-opt-caton="0" class="${!catOn?'on':''}">${t("Off")}</button></div>`)}
    ${catOn ? rowNL(t("Group by subcategory"), `<div class="seg optsw"><button data-opt-subon="1" class="${subOn?'on':''}">${t("On")}</button><button data-opt-subon="0" class="${!subOn?'on':''}">${t("Off")}</button></div>`) : ""}` : ""}
    ${view!=="lists" ? `
    ${/* v3.24: Show all info, next to the columns */""}${rowNL(t("Show all info"), `<div class="seg optsw"><button data-opt-tileall="1" class="${tileAll()?'on':''}">${t("On")}</button><button data-opt-tileall="0" class="${!tileAll()?'on':''}">${t("Off")}</button></div>`)}
    <div class="opthint">${t("Every tile at its full size: the whole note and the full icon. A row grows to fit its tallest tile.")}</div>
` : ""}
    ${/* v3.77 (the household: "something that's folded. So it doesn't take that much space") */""}<button class="optgo optfold" data-optfold="Icons" aria-expanded="${optFolds.has("Icons")}"><span class="optsname">${t("Icons")}</span><span class="optval">${!itemEmojiOn() && !catEmojiOn() ? t("Off") : iconStyle()==="drawn" ? t("Drawn") : t("Emoji")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Icons"></i>
    ${/* v3.51: one Icons row — items, categories, style */""}<div class="optrow optrow-wide optrow-num"><span class="optlabel">${t("Icons")}</span><div class="optwide"><div class="numgrid icongrid">
      <div class="numcell"><span>${t("Items")}</span><div class="seg"><button data-opt-itememoji="1" class="${itemEmojiOn()?'on':''}"><span class="tdswatch tdswatch-ico">${iconStyle()==="drawn"?illSVG("bread"):"🍞"}</span>${t("On")}</button><button data-opt-itememoji="0" class="${!itemEmojiOn()?'on':''}"><span class="tdswatch tdswatch-ico off"></span>${t("Off")}</button></div></div>
      <div class="numcell"><span>${t("Categories")}</span><div class="seg"><button data-opt-catemoji="1" class="${catEmojiOn()?'on':''}"><span class="tdswatch tdswatch-ico">${iconStyle()==="drawn"?catMarkSVG("vegetable"):"🥦"}</span>${t("On")}</button><button data-opt-catemoji="0" class="${!catEmojiOn()?'on':''}"><span class="tdswatch tdswatch-ico off"></span>${t("Off")}</button></div></div>
      <div class="numcell"><span>${t("Style")}</span><div class="seg"><button data-opt-iconstyle="drawn" class="${iconStyle()==='drawn'?'on':''}"><span class="tdswatch tdswatch-ico">${catMarkSVG("vegetable")}</span>${t("Drawn")}</button><button data-opt-iconstyle="emoji" class="${iconStyle()==='emoji'?'on':''}">${t("Emoji")}</button></div></div>
    </div></div></div>
    <div class="opthint">${t("Drawn uses line drawings for items and the nine standard categories; categories you made keep their emoji.")}</div><i class="optsubat" data-optsub=""></i>
    ${/* v2.00 item 2: the appearance slots, the margin steppers and the page-transition controls
          are real preferences, but they are not what someone opens Settings to find — and they sat
          in front of Sort and Smart add. Their own section, folded by default. */""}
    <i class="optgap"></i>
    ${/* v3.48 (the household: "the advanced look should be a feature that could be paid for in future"): an extra — today every
          phone has it (hasExtra); without it the button says so, the page is not drawn, and styles keep working */""}${hasExtra("look") ? `<button class="optaction optlookbtn" id="optLook"><span class="olb-t"><span>${t("Advanced look")}</span><span class="olb-s">${t("Layout, colours, bars, + button and sliders")}</span></span><span class="olb-c" aria-hidden="true">›</span></button>` : `<button class="optaction optlookbtn optlocked" id="optLookLocked" aria-disabled="true"><span class="olb-t"><span>${t("Advanced look")}</span><span class="olb-s">${t("An extra — coming later")}</span></span><span class="olb-c" aria-hidden="true">${LOCK_SVG(16)}</span></button>`}
    ${/* v3.75: the tiles' and the category headings' colours and shape, part of the same extra as Advanced look */""}${hasExtra("look") ? `<button class="optaction optlookbtn" id="optTileLook"><span class="olb-t"><span>${t("Advanced tile look")}</span><span class="olb-s">${t("Colours and shape of tiles and category headings")}</span></span><span class="olb-c" aria-hidden="true">›</span></button>` : ""}
    ${hasExtra("look") ? lookPageHTML({ row, rowNL, numCell, colRow, tileColRow, subhead, sectHR }) : ""}
    ${hasExtra("look") ? tileLookHTML({ colRow, row, rowNL, numCell, subhead, sectHR }) : ""}
    ${sect("Shopping")}${/* v2.30: the store, its order, its aisle map, and what helps while you shop. v3.48: Location is part of Auto-detect */""}
    ${/* v3.74 (the household: "It should be maybe one group … it should be a title for it") */""}${subhead("Your shop")}
    <button class="optaction optlookbtn" id="optShops"><span class="olb-t"><span>${t("Your shops")}</span><span class="olb-s">${esc(tf("You’re at: {x}", { x:optStoreVal() }))}</span></span><span class="olb-c" aria-hidden="true">›</span></button>
    ${/* v3.77 (the household: "for your shop, I want to see all the time store and sort"; the rest under Behaviour, then Adding, then Prices & cards, each closed at first) */""}<button class="optgo optfold" data-optfold="Behaviour" aria-expanded="${optFolds.has("Behaviour")}"><span class="optsname">${t("Behaviour")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Behaviour"></i>${subhead("Behaviour")}
    <button class="optgo optfold" data-optfold="Fly to cart" aria-expanded="${optFolds.has("Fly to cart")}"><span class="optsname">${t("Fly to cart")}</span><span class="optval">${t(OPT_FLY_NAME[flyPref()||"normal"]||"")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Fly to cart"></i>
    ${(()=>{ const fp=flyPref()||"normal"; const fb=(v,l)=>`<button data-opt-fly="${v}" class="${fp===v?'on':''}">${t(l)}</button>`;   /* v3.58 */
      return row(t("Fly to cart"), `<div class="seg">${fb("off","Off")}${fb("fast","Fast")}${fb("normal","Normal")}${fb("slow","Slow")}</div>`); })()}
    <div class="opthint">${t("A ticked item flies into the cart. Until you pick a speed here, it follows your phone's Reduce Motion setting.")}</div><i class="optsubat" data-optsub="Behaviour"></i>
    ${row(t("Sound"), `<div class="seg optsw"><button data-opt-sound="1" class="${soundOn?'on':''}">${t("On")}</button><button data-opt-sound="0" class="${!soundOn?'on':''}">${t("Off")}</button></div>`)}
    ${row(t("Keep screen on"), `<div class="seg optsw"><button data-opt-wake="1" class="${wakePref()?'on':''}">${t("On")}</button><button data-opt-wake="0" class="${!wakePref()?'on':''}">${t("Off")}</button></div>`)}
    <div class="opthint">${t("While the cart has something in it, so the phone does not dim and lock mid-aisle.")}</div>
    ${state.members.length ? `${row(t("Say when I'm shopping"), `<div class="seg optsw"><button data-opt-sayshop="1" class="${sayShopOn()?'on':''}">${t("On")}</button><button data-opt-sayshop="0" class="${!sayShopOn()?'on':''}">${t("Off")}</button></div>`)}${/* v3.23: from People */""}
    <div class="opthint">${t("While you tick things off at a shop, the others see which shop — only its name, for an hour and a half, gone when you finish.")}</div>` : ""}
    ${/* v3.74 (the household): the questions come up while shopping, so their row is here, not in Help */""}${/* v4.11 (O: "a button that I don't even know whether I pressed it or not, and whether it's on or not") */""}${row(t("First-time questions"), `<div class="seg optsw"><button data-opt-onb="1" class="${!onbGet().off?'on':''}">${t("On")}</button><button data-opt-onb="0" class="${onbGet().off?'on':''}">${t("Off")}</button></div>`)}<div class="opthint">${t("Your shops, which shop you are in, pinning it, its aisle map and the first steps are each asked once. Off stops them. Turning it on again also brings back the ones you skipped.")}</div>
    <i class="optsubat" data-optsub=""></i>${/* v4.11 (O: "store, sort, behaviour, adding … that be under your shop") */""}
    <button class="optgo optfold" data-optfold="Adding" aria-expanded="${optFolds.has("Adding")}"><span class="optsname">${t("Adding")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Adding"></i>${subhead("Adding")}
    ${/* the round +: this phone's own side and order */srchAlign()==="bar" ? `${row(t("The + sits on the"), `<div class="seg"><button data-opt-addside="l" class="${addSide()==="l"?'on':''}">${t("Left")}</button><button data-opt-addside="r" class="${addSide()==="r"?'on':''}">${t("Right")}</button></div>`)}
    <div class="opthint">${t("On Shop, Recipes and Week. Its colours, and the order of what it opens, are in Look › Advanced look › + button.")}</div>` : ""}
    ${(view!=="lists") ? `${row(t("Smart add"), `<div class="seg optsw"><button data-opt-smart="1" class="${smartOn()?'on':''}">${t("On")}</button><button data-opt-smart="0" class="${!smartOn()?'on':''}">${t("Off")}</button></div>`)}<div class="opthint">${t("The ✨ button in the add bar. Type or paste a whole list or a recipe — “2 kg chicken, milk and eggs for pancakes” — and it becomes separate items with amounts and categories. What you type is sent to the AI reader; nothing else. Recipes have their own reader and work either way.")}</div>` : ""}
    ${canTalkRec() ? `${row(t("Talk without the keyboard"), `<div class="seg optsw"><button data-opt-talkrec="1" class="${talkRecOn()?'on':''}">${t("On")}</button><button data-opt-talkrec="0" class="${!talkRecOn()?'on':''}">${t("Off")}</button></div>`)}<div class="opthint">${t("Talk listens as soon as you press it, and your voice goes to Google to become text; the app keeps no recording. Off, Talk opens the keyboard, whose own microphone is Apple's. Each phone has its own choice.")}</div>` : ""}
    ${row(t("New items in Regulars"), `<div class="seg optsw"><button data-opt-regnow="1" class="${regNowPref()?'on':''}">${t("On")}</button><button data-opt-regnow="0" class="${!regNowPref()?'on':''}">${t("Off")}</button></div>`)}
    <div class="opthint">${t("What you add with + is kept in Regulars straight away, not only after a shop.")}</div>
    ${(view!=="lists") ? `${row(t("Restock suggestions"), `<div class="seg optsw"><button data-pred-on="1" class="${predictCfg.on?'on':''}">${t("On")}</button><button data-pred-on="0" class="${!predictCfg.on?'on':''}">${t("Off")}</button></div>`, 1).replace("<div ", `<div data-find="${t("Suggest restocks")}" `)}
    ${predictCfg.on ? `${rowNL(t("Remind me"), `<div class="seg"><button data-pred-freq="weekly" class="${predictCfg.freq==='weekly'?'on':''}">${t("Weekly")}</button><button data-pred-freq="monthly" class="${predictCfg.freq==='monthly'?'on':''}">${t("Monthly")}</button></div>`)}
    ${predictCfg.freq==='weekly' ? `<div class="optrow optrow-wide optnl"><span class="optlabel">${t("Day")}</span><div class="optwide">
      <div class="daychips">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=>{ const dv=(i+1)%7; return `<button class="daychip ${predictCfg.day===dv?'on':''}" data-pred-day="${dv}">${d}</button>`; }).join("")}</div></div></div>` : ""}
    <div class="opthint">${t("Suggests restocking items on your schedule, from how often you buy them — on your device. Adds only when you tap.")}</div>` : ""}` : ""}
    ${/* v3.77 (the household: "maybe you should bring it to shopping"): it adds to a list. v4.11 (O: "right at the bottom … It's never really used"): the last row of Adding */""}${(view!=="lists") ? `${row(t("Siri & Shortcuts"), `<button class="storechip" id="optSiri">${t("Set up Siri")}</button>`)}<div class="opthint">${t("Add to any of your lists by voice from anywhere, with an iPhone Shortcut. On Android, share any text to Market List.")}</div>` : ""}
    <i class="optsubat" data-optsub=""></i>${/* v4.11 (O: "the price stuff should have its own … island or menu"; "another one for cards … called membership"): Prices & cards was one row. Shelf prices stays last, greyed: it
          needs a price service that is not set up (feedReady), so there is nothing to switch */""}
    ${(view!=="lists") ? `<i class="optgap"></i><button class="optgo optfold" data-optfold="Prices" aria-expanded="${optFolds.has("Prices")}"><span class="optsname">${t("Prices")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Prices"></i>${subhead("Prices")}
    <button class="optaction" id="optCompare" data-find="${t("Which store is cheaper for this list")}">${t("Which store is cheaper")}</button>
    <button class="optaction" id="optSpend">${t("What we spend")}</button>
      ${row(t("Read the receipt after a shop"), `<div class="seg optsw"><button data-opt-rcptask="1" class="${rcptAskOn()?'on':''}">${t("On")}</button><button data-opt-rcptask="0" class="${!rcptAskOn()?'on':''}">${t("Off")}</button></div>`)}
      <div class="opthint">${(()=>{ const pc=Object.keys(state.prices||{}).length; return pc ? (pc===1 ? tf("{n} item with a remembered price. Kept in this list, shared only with the people on it.", { n:pc }) : tf("{n} items with a remembered price. Kept in this list, shared only with the people on it.", { n:pc })) : t("Read a receipt after a shop and the app remembers what you paid at each store. Free."); })()}</div>
      ${row(t("Share my prices with others"), `<div class="seg optsw"><button data-opt-sharepx="1" class="${sharePxOn()?'on':''}">${t("On")}</button><button data-opt-sharepx="0" class="${!sharePxOn()?'on':''}">${t("Off")}</button></div>`)}<div class="opthint">${t("Shares receipt prices, never your list or your card.")}</div>
      ${(sharePxOn() && !shareEmailAcct()) ? `<div style="margin:0 2px 8px;font-size:12.5px;color:var(--muted2);font-weight:600">${t("Add your email in Your account to share yours — you can already see others'.")}</div>` : ""}
      ${feedReady() ? `${row(t("Weekly shelf prices"), `<div class="seg optsw"><button data-opt-feed="1" class="${feedOn()?'on':''}">${t("On")}</button><button data-opt-feed="0" class="${!feedOn()?'on':''}">${t("Off")}</button></div>`)}<div class="opthint">${/* v3.19 */""}${t("Once a week the app asks a price service (Apify) for the shelf prices of the products you pinned in Edit item › More › Shelf prices. Product names and ids are sent, nothing about you. Household use only — the supermarkets' terms do not allow scraping.")}</div>`
        : `<div class="optrow optdim" id="optFeedOff"><span class="optlabel">${t("Weekly shelf prices")}<span class="olb-s">${t("Not set up yet")}</span></span><span class="optctrl"><div class="seg optsw"><button disabled>${t("On")}</button><button class="on" disabled>${t("Off")}</button></div></span></div>`}
      ${/* v4.11 (O: it "is going to clear everything"): red, last and set apart, as Leave or erase is; and it says for whom */""}${(Object.keys(state.prices||{}).length || (state.spend||[]).length) ? `<div class="optdanger optapart" role="group" aria-label="${t("Clear prices and spending")}"><button class="optaction" id="optPriceClear">${t("Clear prices and spending")}</button><div class="optdhint">${t("For everyone on this list.")}</div></div>` : ""}` : ""}
    <i class="optsubat" data-optsub=""></i><i class="optgap"></i><button class="optgo optfold" data-optfold="Membership" aria-expanded="${optFolds.has("Membership")}"><span class="optsname">${t("Membership")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Membership"></i>${subhead("Membership")}
    ${(view!=="lists") ? `<button class="optgo optfold" data-optfold="Memberships" data-find="${t("Memberships")}" aria-expanded="${optFolds.has("Memberships")}"><span class="optsname">${t("Monthly 10% off")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Memberships"></i>${subhead("Monthly 10% off", "Memberships")}${/* v2.20 the 10% shop: which memberships the household has, the rules (they change), this month */""}
      ${Object.keys(CHAINS).map(k=>{ const c=memb()[k], p=periodOf(new Date(), c.day), u=c.used[p.key];
        return `${row(esc(CHAINS[k].name), `<div class="seg optsw"><button data-memb-on="${k}|1" class="${c.on?'on':''}">${t("On")}</button><button data-memb-on="${k}|0" class="${!c.on?'on':''}">${t("Off")}</button></div>`)}
        ${c.on ? `<div class="optrow optrow-wide optnl optrow-num"><span class="optlabel">${t("Its rules")}</span><div class="optwide"><div class="numgrid">
          <div class="numcell"><span>${t("Off")}</span><div class="seg"><button data-memb-num="${k}|pct|-1" aria-label="Less">−</button><span class="numval">${c.pct}%</span><button data-memb-num="${k}|pct|1" aria-label="More">+</button></div></div>
          <div class="numcell"><span>${t("Up to")}</span><div class="seg"><button data-memb-num="${k}|cap|-5" aria-label="Less">−</button><span class="numval">$${c.cap}</span><button data-memb-num="${k}|cap|5" aria-label="More">+</button></div></div>
          <div class="numcell"><span>${t("From day")}</span><div class="seg"><button data-memb-num="${k}|day|-1" aria-label="${t("Earlier")}">−</button><span class="numval">${c.day}</span><button data-memb-num="${k}|day|1" aria-label="${t("Later")}">+</button></div></div>
        </div></div></div>
        <div class="membstat" data-memb-stat="${k}">${esc(monthName(p))}: ${u ? tf("used on {d}", { d:esc(new Date(u).toLocaleDateString(dateLoc(),{day:"numeric",month:"short"})) }) : (p.daysLeft===1 ? tf("unused · {n} day left", { n:p.daysLeft }) : tf("unused · {n} days left", { n:p.daysLeft }))}
          <button class="storechip" data-memb-used="${k}|${u?0:1}">${u?t("Not used yet"):t("Used it")}</button></div>
        ` : ""}`; }).join("")}
      <div style="margin:6px 2px 10px;font-size:12.5px;color:var(--muted2);font-weight:600">${t("10% off one shop a month. Match these to your membership's rules.")}</div>
      <i class="optsubat" data-optsub="Membership"></i><div class="optsub" data-find="${t("Cards at the till")}">${t("Cards")}</div>${/* v2.31 item 5: kept on this phone only */""}
      ${cardsGet().map(c=>row(esc(c.name), `<div class="seg"><button data-card-open="${esc(c.id)}">${t("Show")}</button><button data-card-edit="${esc(c.id)}">${t("Edit")}</button></div>`)).join("")}
      ${/* v4.11 (O: "it would be nice to be able to add a card in there directly as well"): the same panel as Shop's */""}<button class="optaction" id="optCardAdd" data-card-add="1">+ ${t("Add a card")}</button>
      ${row(t("Ask for a card after a shop"), `<div class="seg optsw"><button data-opt-cardask="1" class="${cardAskOn()?'on':''}">${t("On")}</button><button data-opt-cardask="0" class="${!cardAskOn()?'on':''}">${t("Off")}</button></div>`)}
      <div class="opthint">${t("On this phone only. A card comes up when you finish a shop at its store, and from the cards button at the top of Shop.")}</div>` : ""}
    ${/* v4.11 (O: "Can you make this i button, so that it's a bit less clunky with too much text?"): the two buttons are one row, its text behind the (i) */""}${row(`${t("Copy of my cards")}${cardsGet().length ? `<span class="olb-s" id="optCardsN">${t("In the copy:")} ${cardsCopySays()}</span>` : ""}`, `<div class="cardcopy">${cardsGet().length ? `<button class="storechip" id="optCardsCopy" aria-label="${t("Save a copy of my cards")}">${t("Save")}</button>` : ""}<button class="storechip" id="optCardsBack" aria-label="${t("Bring back cards from a copy")}">${t("Bring back")}</button></div>`)}
    <div class="opthint">${t("Cards are kept on this phone only, with a second copy the app brings back by itself. Keep a saved copy in Files or iCloud Drive for a lost or reset phone — it holds the cards' numbers and photos.")} ${t("Bring back also gives a card that lost its picture the one in the copy.")}</div>
    <i class="optsubat" data-optsub=""></i>
    ${sect("Planning")}${/* v3.74 (the household): what the Plan tab has to set */""}
    ${homeRowHTML()}
    ${(view!=="lists") ? `<div class="optsub">${t("Plan & recipes")}</div>${/* v3.23: a subhead of Smart features */""}${row(t("Meal slots"), `<div class="seg optsw"><button data-opt-mealslots="1" class="${mealSlotsOn()?'on':''}">${t("On")}</button><button data-opt-mealslots="0" class="${!mealSlotsOn()?'on':''}">${t("Off")}</button></div>`)}
    <div class="opthint">${t("Breakfast, lunch, dinner or snack on each planned meal.")}</div>
    ${/* v3.75 (the household: "move it to planning then"): from Shopping › Tiles */""}${rowNL(t("Convert amounts"), `<div class="seg"><button data-opt-units="off" class="${unitsMode()==='off'?'on':''}">${t("Off")}</button><button data-opt-units="metric" class="${unitsMode()==='metric'?'on':''}">${t("Metric")}</button><button data-opt-units="imperial" class="${unitsMode()==='imperial'?'on':''}">${t("Imperial")}</button></div>`)}
    <div class="opthint">${t("Changes how amounts are shown on the list, in recipes and in Smart add, not what is stored — a recipe\'s own wording comes back if you turn this off. Amounts it can\'t read, like “a pinch”, are left alone.")}</div>
    ${/* v4.14 (O: "the question about how many people you cook for", "just worried about the setting being applied silently") */""}<div class="optrow optnl"><span class="optlabel">${t("How many you cook for")}</span><div class="seg cookfor"><button id="optCookLess" aria-label="${t("Fewer")}"${cookFor() ? "" : " disabled"}>−</button><span aria-live="polite">${cookFor() || t("As written")}</span><button id="optCookMore" aria-label="${t("More")}"${cookFor()>=COOK_MAX ? " disabled" : ""}>+</button></div></div>
    <div class="opthint">${t("Recipes show their amounts for this many, and always say so. Each recipe keeps its own number, and meals already planned keep theirs. To have guests, change the number on that meal.")}</div>
    ${/* v3.79 (O's ask) */""}${row(t("Amounts in the method"), `<div class="seg optsw"><button data-opt-stepamt="1" class="${stepAmtOn()?'on':''}">${t("On")}</button><button data-opt-stepamt="0" class="${!stepAmtOn()?'on':''}">${t("Off")}</button></div>`)}
    <div class="opthint">${t("Shows how much of each ingredient where a recipe's method first uses it.")}</div>
    ${/* v3.81 (O: "can't hear timer when finished") */""}${row(t("Recipe timer"), `<button class="storechip" id="optTimerTest">${t("Test")}</button>`)}<div class="optnote" id="tmrSay" role="status">${esc(planTimerSaid())}</div>
    ${row(t("Recipes from other apps"), `<button class="storechip" id="optShareIn">${t("Set up sharing")}</button>`)}<div class="opthint">${t("Send a recipe from TikTok, Instagram or a website to Market List with the Share button.")}</div>${/* O, 27 December 2026: "the social part should be there first, and then it can be removed in the setting to be just local". Only once the database's rules let it (js/social.js) */""}${socOn() ? `<i class="optgap"></i><div class="optsub">${t("Ratings")}</div>${rowNL(t("Likes, dislikes and saves"), `<div class="seg"><button data-opt-soc="e" class="${socPick()!=='l'?'on':''}" aria-pressed="${socPick()!=='l'}">${t("Everyone")}</button><button data-opt-soc="l" class="${socPick()==='l'?'on':''}" aria-pressed="${socPick()==='l'}">${t("My list")}</button></div>`)}
    <div class="opthint">${t("Everyone: a recipe shows how many people like it and saved it, and yours are counted too, without your name. My list: only the people on your list, and yours stay there.")}</div>${socRows(rowNL)}` : ""}` : ""}
    ${sect("Account")}${/* v3.74 (the household): your account, the lists and their people, your data */""}
    ${/* v3.75 (the household, from the mock-up they picked): short groups with the detail folded away — You, This list, Privacy (v3.77: Backup is a row of This list) */""}${subhead("You")}
    ${configured ? `<button class="optgo" data-optgo="Your account"><span class="optsname">${t("Your account")}</span><span class="optval">${acctEmail() ? t("Signed in") : ""}</span><span class="optcaret" aria-hidden="true"></span></button>` : ""}
    <i class="optsubat" data-optsub="Your account"></i>${acctHTML()}<i class="optsubat" data-optsub=""></i>
    ${configured ? `<button class="optaction" data-optgo="Your setup"><span class="optsname">${t("Your setup")}</span><span class="optval">${t({ ok:"Saved", wait:"Saving", bad:"Not saved yet", no:"This phone only" }[setupState()])}</span></button><i class="optsubat" data-optsub="Your setup"></i>${optPg==="Your setup" ? setupHTML() : ""}<i class="optsubat" data-optsub=""></i>` : ""}
    <div class="optrow optnl optlang" data-find="Language Langue"><span class="optlabel">${t("Language")}</span><span class="optctrl"><div class="seg">${LANGS.map(l=>`<button data-opt-lang="${l.code}" lang="${l.code}" class="${appLang===l.code?'on':''}">${l.name}</button>`).join("")}</div></span></div>${/* O, 28 December 2026: "move language into account below your account setting" (from v2.56 it was the first row of Settings). The search finds it in both languages, whichever is showing */""}
    ${/* v3.74 (the household): about this phone, not a help matter */""}${row(t("New versions first"), `<div class="seg optsw"><button data-opt-tester="1" class="${testerOn()?'on':''}">${t("On")}</button><button data-opt-tester="0" class="${!testerOn()?'on':''}">${t("Off")}</button></div>`)}<div class="opthint">${/* v3.20 */""}${t("This phone gets each new version as soon as it is out; the household's other phones get it a day later, so a problem shows here first.")}</div>
    ${(swStatusMaybe(), swPendHTML())}
    <div class="optsub" data-find="${t("Lists & people")}">${t("This list")}</div>
    <button class="optaction" id="optShare" data-find="${t("Share link")}"><span class="optsname">${t("Invite someone home")}</span><span class="optval">${t("Share link")}</span></button>
    <button class="optaction optlookbtn" id="optExport"><span class="olb-t"><span>${t("Share the list as text")}</span><span class="olb-s">${t("To buy and Regulars")}</span></span></button>
    ${state.members.length ? `${accessLocked() ? accessHTML() : "" /* this phone was taken off the list: said where it is seen, not in the fold */}<button class="optgo optfold" data-optfold="People" aria-expanded="${optFolds.has("People")}"><span class="optsname">${t("People")}</span><span class="optval">${people().length}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="People"></i>${subhead("People")}
    <div class="optrow optnl" style="flex-direction:column;align-items:stretch;gap:7px">
      <div class="userlist">${people().map(m=>`<button class="userchip ${m===me?'on':''}" data-switch-user="${esc(m)}">${esc(m)}${m===me?`<span class="ucur">${t("you")}</span>`:""}</button>`).join("")}</div>
    </div>
    ${accessLocked() ? "" : accessHTML()}<i class="optsubat" data-optsub=""></i>` : ""}
    <button class="optgo optfold" data-optfold="History" aria-expanded="${optFolds.has("History")}"><span class="optsname">${t("History")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="History"></i>${subhead("History")}
    ${(()=>{
      /* v1.51: the picker only appears with more than one list — a single-list user does not need to
         be told which one they are looking at. */
      const lists = getLists(); const code = histView || listCode;
      const entries = histRead(code);
      const pick = lists.length>1 ? `<div class="optrow optnl" style="border-bottom:none;padding-bottom:2px"><div class="storegrid">${
        lists.map(l=>`<button data-hist-list="${esc(l.code)}" class="storechip ${code===l.code?'on':''}">${esc(l.name||l.code)}</button>`).join("")}</div></div>` : "";
      if(!entries.length) return pick + `<div style="margin:6px 2px 10px;font-size:12.5px;color:var(--muted2);font-weight:600">${t("Nothing recorded yet. Adding, removing and buying items will show up here.")}</div>`;
      const grp = `${rowNL(t("Group by"), `<div class="seg"><button data-hist-group="day" class="${histGroup==='day'?'on':''}">${t("Day")}</button><button data-hist-group="week" class="${histGroup==='week'?'on':''}">${t("Week")}</button><button data-hist-group="month" class="${histGroup==='month'?'on':''}">${t("Month")}</button></div>`)}`;
      /* v1.52: bucket first, render second. Every bucket is folded unless the user has opened it this
         visit, so the section is a short index of periods rather than 150 rows of log. */
      const buckets=[]; const byKey={};
      for(const e of entries.slice(0,400)){
        const p=histPeriod(e.t||0);
        if(!byKey[p.k]){ byKey[p.k]={ k:p.k, label:p.label, rows:[] }; buckets.push(byKey[p.k]); }
        byKey[p.k].rows.push(e);
      }
      const body = buckets.map(b=>{
        const open = histOpen.has(b.k);
        const head = `<button class="histhead ${open?'open':''}" data-hist-toggle="${esc(b.k)}" aria-expanded="${open?'true':'false'}"><span class="histheadlabel">${esc(b.label)}</span><span class="histheadn">${b.rows.length}</span><span class="histchev">${open?'▾':'▸'}</span></button>`;
        if(!open) return head;
        const rows = b.rows.map(e=>{
          const time=new Date(e.t||0).toLocaleTimeString(dateLoc(),{hour:"numeric",minute:"2-digit"});
          return `<div class="histrow"><span class="histname">${esc(cap(e.n||""))}</span><span class="histact">${esc(t(HIST_LABEL[e.a]||e.a||""))}</span><span class="histtime">${esc(time)}</span></div>`;
        }).join("");
        return head + `<div class="histrows">${rows}</div>`;
      }).join("");
      return pick + grp + `<div class="histlist">${body}</div>`
        + (entries.length>400 ? `<div style="margin:4px 2px;font-size:12.5px;color:var(--muted2);font-weight:600">${tf("Showing the most recent 400 of {n}.", { n:entries.length })}</div>` : "")
        + `<div style="margin:4px 2px 8px;font-size:12.5px;color:var(--muted2);font-weight:600">${t("Kept on this device only — it is not shared with the rest of the household.")}</div>`
        + `<button class="optaction" id="optHistClear" style="margin-top:2px">${t("Clear this list’s history")}</button>`;
    })()}<i class="optsubat" data-optsub=""></i>
    ${/* v3.75: saving and restoring together (the household: saving is "the action before restoring"). v3.77: one row of This list, which opens to them; when each kind is
          taken is said where its copies are */""}<button class="optgo optfold" data-optfold="Backup" aria-expanded="${optFolds.has("Backup")}"><span class="optsname">${t("Backup")}</span><span class="optval">${snapLastVal()}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Backup"></i><div class="optsub" data-find="${t("Your data")}">${t("Backup")}</div>
    <button class="optaction optlookbtn" id="optBackup"><span class="olb-t"><span>${t("Save a backup file")}</span><span class="olb-s">${t("The whole list, to keep outside this phone")}</span></span></button>
    <button class="optgo optfold" data-optfold="Restore" aria-expanded="${optFolds.has("Restore")}"><span class="optsname">${t("Restore")}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Restore"></i>
    <button class="optgo optfold" data-optfold="From this phone" aria-expanded="${optFolds.has("From this phone")}"><span class="optsname">${t("From this phone")}</span><span class="optval">${snapsVal()}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="From this phone"></i><div class="optsub" data-find="${t("Backup")} ${t("Restore")}">${t("From this phone")}</div>
    ${snapsHTML()}${snapWhenHTML()}<i class="optsubat" data-optsub="Restore"></i>
    ${configured ? `<button class="optgo optfold" data-optfold="From online" aria-expanded="${optFolds.has("From online")}"><span class="optsname">${t("From online")}</span><span class="optval">${srvBakVal()}</span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="From online"></i><div class="optsub" data-find="${t("Backup")} ${t("Restore")}">${t("From online")}</div>
    ${srvBakHTML()}<div class="snapnote">${t("Online, one a week is kept, the last four, for everyone on the list.")}</div><i class="optsubat" data-optsub="Restore"></i>` : ""}
    <button class="optaction" id="optRestoreFile" data-find="${t("Backup")} ${t("Restore")}"><span class="optsname">${t("From a backup file")}</span><span class="optval">${t("Choose a file")}</span></button><i class="optsubat" data-optsub=""></i>
    ${catList().some(c=>c.id==="pantry") ? "" : `<button class="optaction" id="optCats13">${t("Use the new categories")}</button><div class="snapnote">${t("Moves this list to the thirteen categories, in the order a shop is walked (Bakery, Deli, Dairy, Pantry, Frozen…). Items and Regulars move to where shops shelve them; categories you made stay. A backup is taken first.")}</div>`}
    ${yd("Privacy")}
    <a class="optaction" id="optPrivacy" href="/privacy.html" data-find="${t("Privacy")}">${t("What the app keeps, and where")}</a><i class="optsubat" data-optsub="Privacy"></i>${optPg==="Privacy" ? privHTML() : ""}<i class="optsubat" data-optsub=""></i>
    ${/* v3.75 (the household): under Privacy, no group of its own */""}<button class="optgo optdel optlookbtn" data-optgo="Leave or erase"><span class="olb-t"><span class="optsname">${t("Leave or erase")}</span><span class="olb-s">${t("Leave this list, empty it, or delete my account")}</span></span><span class="optcaret" aria-hidden="true"></span></button><i class="optsubat" data-optsub="Leave or erase"></i>
    ${/* v3.56 (Settings proposal 1): the four that leave or erase, together at the end of Your data in one red-bordered block, each
       with its own line saying what it does. What each button does is unchanged. Not .opthint: those fold behind a row's (i). */""}<div class="optdanger" role="group" aria-label="${t("Leave or erase")}" data-find="${t("Leave or erase")}">
    ${(me && (state.members||[]).includes(me)) ? `<button class="optaction" id="optLeave">${t("Leave this list")}</button><div class="optdhint">${t("Takes your name off this list, and this phone forgets it. The others keep it.")}</div>` : ""}
    <button class="optaction" id="optEmpty">${t("Empty this list for everyone")}</button><div class="optdhint">${t("Clears what is in this list for everyone: items, Regulars, the plan, prices, spending and what the app has learned.")}</div>
    <button class="optaction" id="optForget">${t("Forget everything on this phone")}</button><div class="optdhint">${t("Clears every list, name, setting and backup on this phone. The shared lists stay for their people.")}</div>
    <button class="optaction" id="acctDel" ${(acct&&acct.busy)?"disabled":""}>${t("Delete my account")}</button><div class="optdhint">${t("Takes your name off every list on this phone, deletes your sign-in, and this phone forgets everything. Lists shared with others stay for them.")}</div>
    ${(acct && acct.del && acct.busy) ? `<div class="rcbusy" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span>${esc(acct.step||"")}</div>` : (acct && acct.del && acct.err) ? `<div class="rpterr" role="alert">${esc(acct.err)}</div>` : ""}
    </div>
    <i class="optsubat" data-optsub=""></i>
    ${sect("Help")}
    <button class="optaction" id="optReport" style="margin-top:10px">${t("Send feedback")}</button>
    ${inboxMine() ? `<button class="optaction" data-optgo="Feedback received"><span class="optsname">${t("Feedback received")}</span></button><i class="optsubat" data-optsub="Feedback received"></i>${optPg==="Feedback received" ? inboxHTML() : ""}<i class="optsubat" data-optsub=""></i>` : ""}
    ${diagSendHTML()}
    <button class="optaction" id="optDiagFold" aria-expanded="${optDiagOpen?"true":"false"}" style="margin-top:10px">${t("Diagnostics")}</button>${/* v3.23: the diagnostics, folded */""}
    ${/* always drawn, so the Settings search finds them; folded = hidden by .optdiagx (wireOptions) unless searching */""}
    <button class="optaction" id="optDiag" style="margin-top:10px">${t("AI diagnostics")}</button>
    <button class="optaction" id="optPriceDiag" style="margin-top:10px">${t("Price diagnostics")}</button>
    <button class="optaction" id="optLocDiag" style="margin-top:10px">${t("Location diagnostics")}</button>
    <div class="optrow optconn"><span class="optlabel">${t("Connection check")}</span><span class="optdiag" id="optConnDiag">${connDiagHTML()}</span></div>${/* v3.74: the result on a line of its own; beside the name, the (i) sat on it */""}<div class="opthint">${t("If saving is slow, a screenshot of this helps find why.")}</div>
    <div class="optrow optconn"><span class="optlabel">${t("Web searches")}</span><span class="optdiag" id="optWebLeft" role="status">${webLeftText()}</span></div>
    ${myUid() ? `<button class="optaction" id="optUid" style="margin-top:10px">${t("Copy this account's id")}</button>` : ""}
    ${stuckLog().length ? `<button class="optaction" id="optStuck" style="margin-top:10px">${tf("Screen log · {n}", { n:stuckLog().length })}</button>` : ""}
    ${(view!=="lists" && sortRun()==="ai") ? `<button class="optaction" id="optResetAI" style="margin:-2px 0 10px">${t("Forget the aisle order learned here")}</button>` : ""}`;
}
function renderSettingsPage(){
  app.innerHTML = `
    <div class="topfix" id="topfix">
      <header>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          ${(setLook || optPg) ? `<button class="backbtn" id="lookBack" aria-label="${t("Back to Settings")}">${BACK_SVG}</button><span class="title disp" role="heading" aria-level="1">${t(setLook ? lookName(lookArea) : optPg)}</span>`
                    : `<button class="backbtn" id="setBack" aria-label="${t(settingsFrom ? "Back to Shop" : planView==="recipes" ? "Back to Recipes" : "Back to Week")}">${BACK_SVG}</button><span class="title disp" role="heading" aria-level="1">${t("Settings")}</span>`}
        </div>
        <div style="display:flex;align-items:center;gap:8px">${updChip()}${syncChip()}</div>
      </header>
    </div>
    <div class="wrap" role="main">
    <div class="zoomwrap"><div class="zoomer ${styl()}" id="zoomer" style="transform:scale(${dens()});transform-origin:top left;width:calc(100% / ${dens()})">
      <div class="optpage${(setLook && hasExtra("look"))?' look':''}">${optionsBody()}</div>
      ${/* v3.75 (the household: "can we put the version number just below help?"): on the first screen, not on Help's page. Outside .optpage, whose last section would take it in */""}${!optPg && !setLook ? `<div id="verFoot" style="text-align:center;font-size:12.5px;color:var(--muted2);font-weight:600" title="Build: ${APP_BUILD_DATE} · hold for diagnostics">${esc(IS_PREVIEW ? APP_VERSION + " · " + t("Preview data") : APP_VERSION)}</div>` : ""}
    </div></div>
    </div>
    ${bottomNav({planId:"planNavS",planActive:false,cartId:"cartNav",cartActive:false})}${userTilesHTML()}
    ${diagOpen?diagSheet():""}
    ${listsOpen?listsSheet():""}${shareHTML()}${joinHTML()}${socSheet()}
    ${rcpt?rcptSheet():""}${MISS?MISS.html():""}${tenSheet?tenSheetHTML():""}${cmpOpen?cmpSheetHTML():""}${occHTML()}${givenHTML()}${changeOver()}${listAskHTML()}${shareHTML1()}${shopsHTML()}${spendOpen?spendSheetHTML():""}${amOpen?amSheetHTML():""}${shopPick?shopPickHTML():""}${priceDiagOpen?priceDiagHTML():""}${cardEdit?cardEditHTML():""}${cardShow?cardShowHTML():""}${stuckOpen?stuckHTML():""}${locDiagOpen?locDiagHTML():""}${rpt?rptSheet():""}${rst?rstSheet():""}${siriOpen?siriSheetHTML():""}${shareInOpen?shareInSheetHTML():""}${dictOpen?dictSheetHTML():""}${noListOpen?noListSheetHTML():""}
    ${listActOpen?listActSheet():""}
  ${newListOpen?newListSheet():""}
    ${editing?editSheet():(_editFoldKey="")}
    ${toast?`<div class="toast" id="toast"><span>${esc(t(toast))}</span>${toastAction?`<button id="undoBtn" class="undobtn">${esc(t(toastAction.label))}</button>${toastAction.more?`<button id="undoMore" class="undobtn">${esc(t(toastAction.more.label))}</button>`:""}`:""}</div>`:""}`;
}
/* v1.81: the sheet is a SWITCHER, not a manager — one tap per row picks a list, the way the
   reference app does it. Reordering, renaming and deleting still live on the Lists page, which
   this links to, so the two are not two half-copies of each other. */
/* v2.57 item 10b: the lists sheet's ⋯ opens this row's actions inline, one row at a time (no Move up/down — rows drag) */
var listOptsCode=null;
function listsSheet(){
  const lists=getLists();
  const rows=lists.map(l=>{ const st=listStats(l.code); const cur=l.code===listCode;
    const sub = st.total ? `${st.total===1?tf("{n} item",{ n:st.total }):tf("{n} items",{ n:st.total })}${st.done?` · ${tf("{n} in cart",{ n:st.done })}`:""}` : t("Empty");
    /* v2.56 item 3: a "⋯" on each row opens what you can do to the list (press & hold still does too); no radio —
       the current list is shown by its border, tint and name colour. A div, so the ⋯ button can sit inside it. */
    return `<div role="button" tabindex="0" class="listpick${cur?' cur':''}" data-list="${esc(l.code)}"${cur?' aria-current="true"':''}>
      <span class="lp-main"><span class="lp-name">${esc(l.name||t('Untitled list'))}</span><span class="lp-sub">${sub}</span></span>
      ${cur ? `<button class="lp-share" data-lo-share="${esc(l.code)}">${SHARE_SVG(18)}<span>${t("Share")}</span></button>` : ""}<button class="lp-more" data-list-more="${esc(l.code)}" aria-label="${t("List options")}" aria-expanded="${listOptsCode===l.code}">${MENU_SVG(20)}</button></div>`
      + (listOptsCode===l.code ? `<div class="lp-opts" data-lo="${esc(l.code)}">
        <button class="optaction" data-lo-rename="${esc(l.code)}">${t("Rename")}</button>
        ${cur ? "" : `<button class="optaction" data-lo-share="${esc(l.code)}">${t("Share")}</button>`}
        <button class="optaction" data-lo-member="${esc(l.code)}">${t("Add a member")}</button>
        <button class="optaction" data-lo-dup="${esc(l.code)}">${t("Duplicate list")}</button>
        <button class="optaction" data-lo-delete="${esc(l.code)}" style="border-color:#C24A33;color:#C24A33">${t("Delete")}</button></div>` : ""); }).join("");
  return `<div class="sheet-bg" id="listsBg"><div class="sheet" id="listsSheetEl">
    <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${t("Your lists")}</div>
    <div class="listrows">${rows||`<p class="empty-sub">${t("No lists yet.")}</p>`}</div>
    ${occRowsHTML()}
    <button class="newlist" id="newList">${t("+ Create new list")}</button>
    <button class="optaction" id="joinLink">${t("Join with a link")}</button>
  </div></div>`;
}
function chipsHTML(activeCat){ return catList().map(c=>
  `<button class="catchip" data-ec="${c.id}" style="${activeCat===c.id?`background:${c.color};border-color:${c.color};color:#fff`:''}">${catIcon(c,15)} ${esc(catLabel(c))}</button>`).join(""); }

/* v4.11 (O): a small picture before the name, so you see at once what you're changing: its photo, else its drawing, else its category's mark */
function edPic(ed){ const p=photoGet(ed.ph), c=CAT(ed.cat), k=drawKey(ed.name); return `<span class="edpic"${c&&c.color ? ` style="--pc:${c.color}"` : ""} aria-hidden="true">${p && (p.d||p.t) ? `<img src="${esc(p.d||p.t)}" alt="" />` : k ? illSVG(k) : c ? catIconSure(c, 26) : ""}</span>`; }
function editSheet(){
  if(editing.kind==="newcat"){
    return `<div class="sheet-bg kbpin" id="sheetBg"><div class="sheet" id="sheet">
      <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${t("New category")}</div>
      <div style="display:flex;gap:8px;align-items:center">
        ${iconEditorHTML()}
        <input id="catName" value="${esc(editing.label)}" placeholder="${t("Category name")}" style="flex:1;min-width:0;padding:12px 14px;border-radius:14px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text)" />
      </div>
      <div id="stripWrap">${iconStripHTML()}</div>
      <input id="iconFile" type="file" accept="image/*" style="display:none" />
      <input id="emojiKbd" inputmode="text" autocomplete="off" style="position:absolute;opacity:0;height:1px;width:1px;pointer-events:none;left:-9999px" />
      <div style="display:flex;gap:8px;margin-top:16px">
        <button id="newCancel" style="padding:13px 16px;border-radius:14px;border:2px solid var(--ink);background:transparent;color:var(--text);font-weight:700;font-size:15px">${t("Cancel")}</button>
        <button id="newCreate" style="flex:1;padding:13px;border-radius:14px;border:none;background:var(--btn);color:#fff;font-weight:800;font-size:15px">${t("Create")}</button>
      </div>
    </div></div>`;
  }
  if(editing.kind==="cat"){
    const cs=catList(); const idx=cs.findIndex(c=>c.id===editing.id); const n=cs.length;
    const cat=cs[idx]||{subs:[]}; const subs=cat.subs||[];
    const subRows = subs.length ? subs.map((s,i)=>
      `<div class="subrow2">
        <input class="subedit" data-sublabel="${s.id}" value="${esc(s.label)}" />
        <button class="iconmini" data-subup="${s.id}" ${i===0?'disabled style="opacity:.35"':''}>↑</button>
        <button class="iconmini" data-subdown="${s.id}" ${i===subs.length-1?'disabled style="opacity:.35"':''}>↓</button>
        <button class="iconmini subdel" data-sub="${s.id}" style="color:#C24A33">×</button>
      </div>`).join("") : `<div class="none" style="margin-top:6px">${t("No subcategories yet")}</div>`;
    return `<div class="sheet-bg kbpin" id="sheetBg"><div class="sheet" id="sheet">
      <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${t("Edit category")}</div>
      <div style="display:flex;gap:8px;align-items:center">
        ${iconEditorHTML()}
        <input id="catName" value="${esc(editing.label)}" style="flex:1;min-width:0;padding:12px 14px;border-radius:14px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text)" />
        <div style="display:flex;flex-direction:column;align-items:center;gap:3px">
          <div style="font-size:11px;color:var(--muted);font-weight:700;white-space:nowrap">${tf("{a} of {b}", { a:idx+1, b:n })}</div>
          <div style="display:flex;gap:4px">
            <button class="iconbtn" id="moveUp" ${idx<=0?'disabled style="opacity:.35"':''} style="font-size:16px">↑</button>
            <button class="iconbtn" id="moveDown" ${idx>=n-1?'disabled style="opacity:.35"':''} style="font-size:16px">↓</button>
          </div>
        </div>
      </div>
      <div id="stripWrap">${iconStripHTML()}</div>
      <input id="iconFile" type="file" accept="image/*" style="display:none" />
      <input id="emojiKbd" inputmode="text" autocomplete="off" style="position:absolute;opacity:0;height:1px;width:1px;pointer-events:none;left:-9999px" />
      <div style="margin-top:16px"><button id="addSubBtn" style="border:none;background:var(--chip);color:var(--text);font-size:12px;font-weight:700;padding:7px 12px;border-radius:999px">${t("+ Add subcategory")}</button></div>
      <div style="margin-top:8px">${subRows}</div>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button id="catRemove" style="padding:13px 16px;border-radius:14px;border:2px solid #C24A33;background:transparent;color:#C24A33;font-weight:700;font-size:15px">${t("Delete")}</button>
        <button id="catSave" style="flex:1;padding:13px;border-radius:14px;border:none;background:var(--btn);color:#fff;font-weight:800;font-size:15px">${t("Save")}</button>
      </div>
    </div></div>`;
  }
  if(editing.kind==="bacat"){
    const shown = catList().filter(c=> state.items.some(i=>catShown(i.cat)===c.id) || c.custom).length;
    const n = shown+1; const idx = Math.max(0, Math.min(editing.pos|0, shown));
    return `<div class="sheet-bg kbpin" id="sheetBg"><div class="sheet" id="sheet">
      <div class="disp" style="font-weight:800;font-size:17px;margin-bottom:12px">${t("Edit “Buy again”")}</div>
      <div style="display:flex;gap:8px;align-items:center">
        ${iconEditorHTML()}
        <input id="catName" value="${esc(editing.label)}" style="flex:1;min-width:0;padding:12px 14px;border-radius:14px;border:2px solid var(--ink);outline:none;background:var(--card);color:var(--text)" />
        <div style="display:flex;flex-direction:column;align-items:center;gap:3px">
          <div style="font-size:11px;color:var(--muted);font-weight:700;white-space:nowrap">${tf("{a} of {b}", { a:idx+1, b:n })}</div>
          <div style="display:flex;gap:4px">
            <button class="iconbtn" id="baUp" ${idx<=0?'disabled style="opacity:.35"':''} style="font-size:16px">↑</button>
            <button class="iconbtn" id="baDown" ${idx>=n-1?'disabled style="opacity:.35"':''} style="font-size:16px">↓</button>
          </div>
        </div>
      </div>
      <div id="stripWrap">${iconStripHTML()}</div>
      <input id="iconFile" type="file" accept="image/*" style="display:none" />
      <input id="emojiKbd" inputmode="text" autocomplete="off" style="position:absolute;opacity:0;height:1px;width:1px;pointer-events:none;left:-9999px" />
      <div style="display:flex;gap:8px;margin-top:16px">
        <button id="baDeleteHist" style="padding:13px 12px;border-radius:14px;border:2px solid #C24A33;background:transparent;color:#C24A33;font-weight:700;font-size:14px">${t("Delete history")}</button>
        <button id="baCatSave" style="flex:1;padding:13px;border-radius:14px;border:none;background:var(--btn);color:#fff;font-weight:800;font-size:15px">${t("Save")}</button>
      </div>
    </div></div>`;
  }
  const isItem = editing.kind==="item";
  editFold(editing.kind + "|" + (editing.id || editing.origName || ""));   // v2.57 item 9a
  const qtyBlock = `<div class="qstep"><button id="qMinus">−</button><span style="min-width:22px;text-align:center;font-weight:800;font-size:16px">${editing.qty||1}</span><button id="qPlus">+</button></div>`;
  /* v2.70: Save and Delete take the tile shape — the pills' roundness and border width, 44px tall */
  const btnDelStyle = "display:inline-flex;align-items:center;justify-content:center;gap:6px;height:44px;box-sizing:border-box;padding:0 14px;border-radius:var(--epillrad, 999px);border:1.5px solid #C24A33;background:transparent;color:#C24A33;font-weight:700;font-size:var(--edfs, 15px)";
  const btnSaveStyle = "flex:1;height:44px;box-sizing:border-box;padding:0 14px;border-radius:var(--epillrad, 999px);border:1.5px solid var(--btn);background:var(--btn);color:#fff;font-weight:800;font-size:var(--edfs, 15px)";
  const selCat = CAT(editing.cat);
  const moreSum = [ whereNames(whereIds({ where:editing.where||"" })).join(", "), (editing.tags||[]).includes("urgent") ? t("Urgent") : "", (editing.tags||[]).includes("discount") ? t("If on sale") : "", (isItem && editing.ph) ? t("Photo") : "" ].filter(Boolean).join(" · ");   // v3.10 (U5): what is set under More
  /* v3.36 (the household's design): in Variable rows, Where to buy sits on the line with quantity, unit and category; Urgent and
     If on sale are always shown, and an arrow at the end of their line opens the photo (and shelf prices) under it */
  const vLay = lkLay("edit","rows")==="v", hasMore = isItem || editing.kind==="ba";
  const moreBox = vLay && hasMore ? photoSecHTML(editing) + feedSecHTML() : "";
  return `<div class="sheet-bg kbpin" id="sheetBg"><div class="sheet" id="sheet" data-look="edit">
    ${/* v2.63 item D: the title IS the name field; then flags, Quantity, Measure, price, Note, Category, Where to buy (no Subcategory) */""}
    ${/* v2.70: the last price sits in the title row; the flags move down to just above the buttons */""}
    ${/* v2.71: the Note moves up to right below the title; "Measure" is now "Unit" */""}
    <div class="edtitlerow">${edPic(editing)}<input id="editName" class="edtitle" value="${esc(editing.name)}" aria-label="${t("Item name")}" />${priceLine(editing.name, { compact:true, note:editing.note||"" })}</div>
    <div class="edrows">${/* v2.74: the rows, each with its open choices, in a cell — Customise the look › Sheets › Layout lays them out */""}
    <div class="edcell" data-row="note">${noteSecHTML(editing.note||"", editing.name, { input:'id="editNote"', chip:"data-en-chip" })}</div>
    <div class="edcell" data-row="qty"><div class="editsec edrow"><span class="editsec-l">${t("Quantity")}</span><span class="eqty"><button id="qMinus" aria-label="${t("Less")}">−</button><span>${editing.qty||1}</span><button id="qPlus" aria-label="${t("More")}">+</button></span></div></div>
    <div class="edcell" data-row="unit"${wOpen==="edit"?' data-open="1"':''}><button class="editsec" data-w-open="edit" aria-expanded="${wOpen==="edit"}" aria-label="${t("Unit")}"><span class="editsec-l">${t("Unit")}</span><span class="editsec-v"><span class="edval">${esc(editing.weight||t("Unit"))} <span class="editsec-ch">${wOpen==="edit"?'▾':'▸'}</span></span></span></button>
    ${weightChips("edit", editing.weight)}</div>
    <div class="edcell" data-row="cat"${editCatOpen?' data-open="1"':''}><button class="editsec" id="ecHead" aria-label="${t("Category")}"><span class="editsec-l">${t("Category")}</span><span class="editsec-v"><span class="edval">${selCat?`${catIcon(selCat,14)} ${esc(catLabel(selCat))}`:'—'} <span class="editsec-ch">${editCatOpen?'▾':'▸'}</span></span></span></button>
    ${editCatOpen ? `<div class="edchips">${chipsHTML(editing.cat)}<button class="catchip" id="ecAddCat" style="border-style:dashed;font-weight:800">${t("＋ New")}</button></div>` : ""}</div>
    ${hasMore && !vLay ? `<div class="edcell" data-row="more"><button class="editsec edmore" id="edMore" aria-expanded="${editMoreOpen}" aria-label="${t("More")}"><span class="editsec-l">${t("More")}</span><span class="editsec-v"><span class="edval">${esc(moreSum)} <span class="editsec-ch">${editMoreOpen?'▾':'▸'}</span></span></span></button></div>` : ""}
    ${hasMore && !vLay && editMoreOpen ? `${photoSecHTML(editing)}${/* v2.96 PHOTOS hook */""}` : ""}
    ${hasMore && (vLay || editMoreOpen) ? (()=>{ const ws=rcSavedStores(), w=editing.where||"", wl0=whereIds({ where:w }), wl=ws.filter(s=>wl0.some(x=>sameShop(x, s.id))).map(s=>s.id), cur=whereNames(wl0).join(", ");
      return `<div class="edcell" data-row="where"${editWhereOpen?' data-open="1"':''}><button class="editsec" id="ewHead" aria-expanded="${editWhereOpen}" aria-label="${t("Where to buy")}"><span class="editsec-l">${t("Where to buy")}</span><span class="editsec-v"><span class="edval">${esc(cur||t("Anywhere"))} <span class="editsec-ch">${editWhereOpen?'▾':'▸'}</span></span></span></button>
      ${editWhereOpen ? `<div class="edchips"><button class="catchip" data-ew="" style="${!w?'background:var(--btn);border-color:var(--btn);color:#fff':''}">${t("Anywhere")}</button>${ws.map(s=>`<button class="catchip" data-ew="${esc(s.id)}" style="${wl.includes(s.id)?'background:var(--btn);border-color:var(--btn);color:#fff':''}" aria-pressed="${wl.includes(s.id)}">${esc(s.name)}</button>`).join("")}</div>` : ""}</div>`; })() : ""}
    ${hasMore && !vLay && editMoreOpen ? feedSecHTML() : ""}${/* v3.19 shelf prices */""}
    </div>
    ${hasMore && (vLay || editMoreOpen) ? `<div class="edchips edflags${vLay?' edflagrow':''}" style="flex-wrap:nowrap">${[{k:"urgent",label:t("Urgent")},{k:"discount",label:t("If on sale")}].map(f=>{ const on=(editing.tags||[]).includes(f.k); return `<button class="flagchip${on?' on':''}" data-flag="${f.k}"><span aria-hidden="true">${FLAG_ICON[f.k]}</span>${f.label}</button>`; }).join("")}${vLay && moreBox ? edArrowHTML(editMoreOpen, 'id="edMore"') : ""}</div>` : ""}
    ${vLay && moreBox && editMoreOpen ? `<div class="edmorebox">${moreBox}</div>` : ""}
    <div style="display:flex;gap:8px;margin-top:16px">
      <button id="delBtn" style="${btnDelStyle}">${TRASH_SVG(17)}${t("Delete")}</button>
      ${isItem ? `<button class="ed-another" id="edAnother" style="${btnDelStyle.replace(/#C24A33/g,"var(--line)").replace("color:var(--line)","color:var(--ink)")}" aria-label="${esc(tf("Add another {name}", { name:cap(editing.name||"") }))}">+ ${t("Another")}</button>` : ""}
      <button id="saveBtn" style="${btnSaveStyle}">${t("Save")}</button>
    </div>
  </div></div>`;
}

/* v3.36: the arrow at the end of the Urgent / If on sale line — it opens what is under it (the photo, shelf prices) */
function edArrowHTML(open, attr){ return `<button class="flagchip edarrow" ${attr} aria-expanded="${open}" aria-label="${t("More")}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${open?'M6 15l6-6 6 6':'M6 9l6 6 6-6'}"/></svg></button>`; }
function wireAddBar(){
  const mi=document.querySelector("#mainInput");   // v1.49: the sheet lives in <body>, not under #app
  const mc=document.querySelector("#mainClear");
  const toggleClear=(el,btn)=>{ if(btn) btn.classList.toggle("show", !!(el&&el.value.trim())); };
  const commit=(text)=>{ const t=(text||"").trim(); if(!t) return; draftMain=""; playPlan(true);
    addKeepScroll(()=>stageAdds(()=>addEntries(t,null)));
    const m2=document.getElementById("mainInput"); if(m2){ m2.value=""; m2.focus(); } };
  if(mi){ mi.value=draftMain; grow(mi); toggleClear(mi,mc);
    mi.oninput=()=>{ if(addEditId) leaveAddEdit(mi.value); else draftMain=mi.value; grow(mi); toggleClear(mi,mc); if(addOpen) refreshAddBody(); };   // v1.32 typing returns from the details panel to search
    mi.onkeydown=e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault();
      /* v1.40 item 1: the keyboard's blue tick now finishes the whole add flow — commit whatever is
         typed, then land back on the shop page. It used to only commit and leave the sheet open. */
      if(addOpen){
        /* v1.44 item 5: the return key is the "I'm done" gesture — commit what's typed and land back on
           the shop page. With the edit panel open the bar only MIRRORS the item that is already on the
           list, so committing its text would add a duplicate; only the prefix typed before it is real. */
        const raw = addEditId ? (addEditPrefix||"") : (mi.value||"");
        const t = raw.trim().replace(/,\s*$/,"");
        if(t && !addEditId && smartOn() && looksLikeSentence(t)){ draftMain=t; smartAddText(t); return; }   // v3.32: the blue tick on a message reads it with Smart add
        if(t){ draftMain=""; playPlan(true); stageAdds(()=>addEntries(t,null)); }
        commitAddSheet(); return; }
      commit(mi.value); } };
    mi.onpaste=e=>{ const t=(e.clipboardData||window.clipboardData).getData("text");
      if(t && looksLikeSentence(t)){ if(smartOn()){ e.preventDefault(); mi.value=t; draftMain=t; smartAddText(t); } return; }   // v3.32: a message goes to Smart add (or, with Smart add off, simply into the box) — never split as a list
      const looksLikeBlock = t && (t.indexOf("\n")>=0 || /\b(meat|fruit|vegetable|veg|fresh|bulk|asian|alcohol|health|others)\s*:/i.test(t) || t.split(",").length>2);
      if(looksLikeBlock){ e.preventDefault(); commit(t); } }; }
  if(mc){ mc.onpointerdown=e=>e.preventDefault(); mc.onclick=()=>{ if(mi){ mi.value=""; draftMain=""; grow(mi); toggleClear(mi,mc); if(addOpen) refreshAddBody(); mi.focus(); } }; }
}
function wire(){
  const et=app.querySelector("#elseToggle"); if(et) et.onclick=()=>{ elseOpen=!elseOpen; render(); };   // v2.22 R17
  wireAddSheet();
  wireSmartSheet(); wireVoice(); wireSiri();
  wireRcptSheet(); if(MISS) MISS.wire(); wireTenSheet(); wireCmp(); wireSpend(); wireLook(); wireAisleMap(); wireShopMenu(); wireShops(); wireListAsk(); wireHome(); wireOcc(); wireGiven(); wireShare1(); wirePriceDiag(); wireCards(); wireStuck(); wireBaNew(); wireLocDiag(); wireRptSheet(); wireRstSheet(); wireShare(); wireJoin(); { const lj=app.querySelector("#lockJoin"); if(lj) lj.onclick=joinOpen; }
  { const cb=app.querySelector("#checkedbar.drop"); if(_cartDropping){ const done=()=>{ _cartDropping=false; };
      if(cb && !matchMedia("(prefers-reduced-motion: reduce)").matches){ cb.addEventListener("animationend", done, { once:true }); setTimeout(done, 700); } else done(); } }
  const chh=app.querySelector("#checkedHead"); if(chh) chh.onclick=()=>{ if(_cartDropping) return;   /* v2.72: a stray tap from the tick that moved the list */
    collapse.checked = !(collapse.checked!==false); localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); };
  const ca=app.querySelector("#collapseAll"); if(ca) ca.onclick=()=>{ const ids=catList().filter(c=>state.items.some(i=>catShown(i.cat)===c.id)).map(c=>c.id);
    const open=ids.some(id=>!collapse.cats.includes(id)) || (state.buyAgain.length>0 && collapse.ba);
    collapse.cats = open ? ids.slice() : [];
    collapse.ba = open ? false : true;
    localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); };

  /* item pills: tap = check, hold = edit */
  /* v2.57 item 10a: hold (450 ms) then move more than 8px drags the item within its row (itemDragStart); a hold without
     movement still opens Edit item, a tap still ticks. touch-action and the touchmove block apply only once held. */
  { const tn=app.querySelector("#tripNew"); if(tn) tn.onclick=tripShow; }
  app.querySelectorAll("[data-pill]").forEach(b=>{ const id=b.dataset.pill;
    let down=null, drag=null;
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointerdown=e=>{ pressStart(); down={ x:e.clientX, y:e.clientY }; };
    b.onpointermove=e=>{ if(!down) return; const dx=e.clientX-down.x, dy=e.clientY-down.y;
      if(!drag){ if(!longFired || Math.hypot(dx,dy)<=8) return; drag=itemDragStart(b,e); if(!drag){ down=null; return; } }
      tileDragMove(drag, e, dx, dy); };
    b.onpointerleave=()=>{ if(!drag) pressCancel(); };
    b.onpointercancel=()=>{ pressCancel(); down=null; if(drag){ const d=drag; drag=null; tileDragEnd(d,false); } };
    b.addEventListener("touchmove", e=>{ if(down && longFired) e.preventDefault(); }, { passive:false });
    b.onpointerup=(e)=>{ pressCancel(); down=null;
      if(drag){ const d=drag; drag=null; tileDragEnd(d,true); return; }
      const it=state.items.find(i=>i.id===id); if(!it) return;
      if(longFired){ quickEdit=null;
        if(!it.checked){ const nb = b.previousElementSibling && b.previousElementSibling.dataset && b.previousElementSibling.dataset.pill ? b.previousElementSibling : (b.nextElementSibling && b.nextElementSibling.dataset && b.nextElementSibling.dataset.pill ? b.nextElementSibling : null);
          regHoldStart(`[data-pill="${CSS.escape(id)}"]`, nb ? `[data-pill="${CSS.escape(nb.dataset.pill)}"]` : null); }   // v3.45: the page stays put after the edit
        editing={kind:"item", ...it}; render(); return; }
      if(e.target.closest("[data-qmore]")){ quickEdit = (quickEdit===id ? null : id); render(); return; }
      quickEdit=null;
      if(!b.classList.contains("picking")) tickHold(b);   // v3.58: the page keeps its place through the redraw
      if(shopMode && !it.checked){                        // A23 show the tick first, pause, then fly into the cart
        if(b.classList.contains("picking")) return;
        const circle=b.querySelector(".pcheck"); if(circle) circle.textContent="✓";
        b.classList.add("picking");
        setTimeout(()=>{ if(flyItemToCart(b, it)) _cartPending++; toggleItem(id); }, 260);
        return;
      }
      toggleItem(id); }; });

  /* category header: tap = collapse, hold = edit/reorder/remove */
  app.querySelectorAll("[data-cat]").forEach(b=>{ const id=b.dataset.cat;
    const has=state.items.some(i=>catShown(i.cat)===id);   // v2.17: Others holding only items whose category is gone still folds
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointerdown=pressStart; b.onpointerleave=pressCancel; b.onpointercancel=pressCancel;
    b.onpointerup=()=>{ pressCancel(); if(longFired){ const c=CAT(id); editing={kind:"cat", id, label:c.label, emoji:c.img?"":(c.emoji||""), img:c.img||"", color:c.color, iconManual:!!c.img}; render(); }
      else if(has){ toggleCat(id); } }; });

  /* v1.63 item 2: Urgent collapses like any other section. It is not a real category, so it gets its
     own attribute rather than being fed to the `[data-cat]` handler, whose long-press would call
     CAT("__urgent") and open an editor for a category that does not exist. */
  app.querySelectorAll("[data-urgentc]").forEach(b=>b.onclick=()=>toggleCat("__urgent"));

  app.querySelectorAll("[data-add]").forEach(b=>{ const id=b.dataset.add;
    b.onclick=()=>{ const opening = catEntry!==id; if(catEntry===id){ catEntry=null; } else { catEntry=id; draftCatText=""; } render(); if(opening) catAddTop(id); const ci=app.querySelector("#catInput"); if(ci) ci.focus(); }; });
  const ci=app.querySelector("#catInput"), cab=app.querySelector("#catAddBtn"), cc=app.querySelector("#catClear");
  const toggleCC=()=>{ if(cc) cc.classList.toggle("show", !!(ci&&ci.value.trim())); };
  if(ci){ ci.value=draftCatText; ci.focus(); grow(ci); toggleCC();
    ci.oninput=()=>{ draftCatText=ci.value; grow(ci); toggleCC(); refreshCatSuggest(); };
    ci.onkeydown=e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); addEntries(ci.value,catEntry); ci.value=""; draftCatText=""; grow(ci); toggleCC(); ci.focus(); } }; }
  if(cc){ cc.onpointerdown=e=>e.preventDefault(); cc.onclick=()=>{ if(ci){ ci.value=""; draftCatText=""; grow(ci); toggleCC(); ci.focus(); } }; }
  /* v1.74 item 1: a suggestion adds straight into the category and leaves the box focused, so several
     can be tapped in a row. pointerdown is cancelled for the same reason it is on #catAddBtn — a tap
     that moves focus takes the keyboard with it. */
  wireCatSuggest();
  if(cab){ cab.onpointerdown=e=>e.preventDefault(); cab.onclick=()=>{ const v=app.querySelector("#catInput").value; addEntries(v,catEntry); draftCatText=""; render(); const x=app.querySelector("#catInput"); if(x){ x.focus(); grow(x); } }; }

  const sb=app.querySelector("#sweepBtn"); if(sb) sb.onclick=()=>{ if(Date.now()-_cartDropAt < 250) return; sweep(); };   /* v3.93: it comes up near the thumb, so not on the second half of the double tap that brought it */   // v2.13: not onclick=sweep — the click event became the toast's text ("[object PointerEvent]")
  app.querySelectorAll("[data-merge-go]").forEach(b=>b.onclick=()=>mergeCluster(b.dataset.mergeGo));   // v1.15 merge-duplicates card now lives on the combined page
  app.querySelectorAll("[data-merge-x]").forEach(b=>b.onclick=()=>mergeDismiss(b.dataset.mergeX));
  const mHide=app.querySelector("[data-merge-hide]"); if(mHide) mHide.onclick=mergeHideAll;
  const ub=app.querySelector("#undoBtn"); if(ub) ub.onclick=()=>{ if(toastAction) toastAction.fn(); }; { const um=app.querySelector("#undoMore"); if(um) um.onclick=()=>{ if(toastAction && toastAction.more) toastAction.more.fn(); }; }
  const bh=app.querySelector("#baHead"); if(bh){ bh.oncontextmenu=e=>e.preventDefault();
    bh.onpointerdown=pressStart; bh.onpointerleave=pressCancel; bh.onpointercancel=pressCancel;
    bh.onpointerup=()=>{ pressCancel();
      if(longFired){ editing={kind:"bacat", label:state.baMeta.label||"Buy again", emoji:state.baMeta.img?"":(state.baMeta.emoji||"↩"), img:state.baMeta.img||"", color:"#6AA8FF", iconManual:true, pos:state.baMeta.pos|0}; render(); }
      else { toggleBA(); } }; }

  /* buy-again: tap = restore, hold = edit (remove lives inside the edit popup) */
  app.querySelectorAll(".ba-restore").forEach(b=>{ const _p=b.dataset.restore.split("|"), cat=_p.pop(), name=_p.join("|"), note=b.dataset.regNote||"";
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointerdown=pressStart; b.onpointerleave=pressCancel; b.onpointercancel=pressCancel;
    b.onpointerup=()=>{ pressCancel();
      if(longFired){ const en=regFind(name,cat,note); editing={kind:"ba", name, cat, qty:(en?en.qty||1:1), weight:(en?en.weight||"":""), sub:(en?en.sub||"":""), note:(en?en.note||"":note), where:(en?en.where||"":""), tags:regTags(en), origName:name, origCat:cat, origNote:(en?en.note||"":note)}; render(); }
      else { restore(name,cat,note); } }; });
  const cba=app.querySelector("#clearBA"); if(cba) cba.onclick=()=>{ const prev=snapState(); const now=Date.now(); state.baTomb=state.baTomb||{}; state.buyAgain.forEach(e=>{ state.baTomb[baKey(e)]=now; }); state.buyAgain=[]; save(); render(); showUndo(prev,"Buy-again cleared"); };

  const dsh=app.querySelector("#doneShop"); if(dsh) dsh.onclick=()=>{ if(state.items.some(i=>i.checked)){ finishOpen=true; render(); } else gotoPage(1); };
  const fbg=app.querySelector("#finishBg"); if(fbg) fbg.onclick=e=>{ if(e.target===fbg){ finishOpen=false; render(); } };
  const fsv=app.querySelector("#finishSave"); if(fsv) fsv.onclick=()=>{ finishOpen=false; sweep(); gotoPage(1); };
  const frc=app.querySelector("#finishRcpt"); if(frc) frc.onclick=()=>{ finishOpen=false; render(); rcPick(); };
  const fkp=app.querySelector("#finishKeep"); if(fkp) fkp.onclick=()=>{ finishOpen=false; gotoPage(1); };
  const ssh=app.querySelector("#startShop"); if(ssh) ssh.onclick=()=>gotoPage(1);
  const aiAp=app.querySelector("[data-ai-apply]"); if(aiAp) aiAp.onclick=aiApplyProposal;   // B7 accept the proposed aisle order
  const aiKp=app.querySelector("[data-ai-keep]"); if(aiKp) aiKp.onclick=aiDismissProposal;   // B7 revert / keep current
  const lsw=app.querySelector("#listSwitch"); if(lsw) lsw.onclick=()=>{ listsOpen=true; render(); };   // v1.81 title opens the switcher
  const nrl=app.querySelector("#newerReload"); if(nrl) nrl.onclick=()=>swMsg({ t:"release" }).then(()=>reloadHere());   // v2.49 S9 newer-data card
  const icd=app.querySelector("#installDone"); if(icd) icd.onclick=installDismiss;   // v2.15 install card
  const nxn=app.querySelector("#noticeNext"); if(nxn) nxn.onclick=()=>{ _noticeAt++; render(); };   // v3.01 (U2) the next message
  app.querySelectorAll("[data-locpick]").forEach(b=>b.onclick=()=>{ const ch=locState.choose||[], id=b.dataset.locpick; locPickSet(ch, id); pinLog({ k:"pick", id, acc:Math.round(locState.acc||0), of:ch.map(x=>[x, Math.round(distM(locState.here, storeCoord(storeById(x))))]) });   // v3.40
    learnSpot(id, locState.here, locState.acc); locState.nearId=id; locState.choose=null; render(); });
  const cwo=app.querySelector("#cardWrong"); if(cwo) cwo.onclick=()=>{ cardWrongOpen=true; render(); };   // v3.39
  const cwb=app.querySelector("#cardWrongBack"); if(cwb) cwb.onclick=()=>{ cardWrongOpen=false; render(); };
  const cws=app.querySelector("#cardWrongShop"); if(cws) cws.onclick=()=>{ cardWrongOpen=false; shopPickOpen(); };
  if(cardWrongOpen) app.querySelectorAll("#cardNudge [data-card-use], #cardNudge #cardNudgeNone, #cardNudge #cardNudgeAdd").forEach(b=>{ if(b._w) return; b._w=1; b.addEventListener("click", ()=>{ cardWrongOpen=false; }, { capture:true }); });
  const sw=app.querySelector("#syncWarn"); if(sw) sw.onclick=()=>showToast("Your changes are kept on this phone and are sent as soon as the app can reach your list. If this stays, close the app and open it again.");   // v3.39
  const upr=app.querySelector("#updReady"); if(upr) upr.onclick=()=>reloadHere();   // v3.39
  /* v3.58: the finished-trip card and the folded Regulars */
  const fd=app.querySelector("#finDone"); if(fd) fd.onclick=()=>sweep();
  const fr=app.querySelector("#finRcpt"); if(fr) fr.onclick=()=>{ rcptNudgeClear(); render(); rcPick(); };
  const rs=app.querySelector("#regShopShow"); if(rs) rs.onclick=()=>{ _regShopOpen=(activeStore()||{}).id||null; render(); };   // render: the button stops glowing at once
  onbWire();   // v2.48 first-time cards

  const icg=app.querySelector("#installGo"); if(icg) icg.onclick=()=>{ const p=_bip; _bip=null; if(!p){ installDismiss(); return; }
    try{ p.prompt(); (p.userChoice||Promise.resolve()).finally(installDismiss); }catch(e){ installDismiss(); } };
  const pnv=app.querySelector("#planNav"), wkn=app.querySelector("#weekNav"); if(pnv) pnv.onclick=()=>goTab("recipes"); if(wkn) wkn.onclick=()=>goTab("week");   // Plan tab
  const cn=app.querySelector("#cartNav"); if(cn) cn.onclick=()=>{ if(_low && state.items.length){ lowEnd(); render(); window.scrollTo(0,0); } else gotoPage(1); };   // v4.08
  /* v1.89: a tap adds an item; a press-and-hold offers where the button itself should live. The
     alignment has been in Settings since v1.88, roughly two screens down "Bars and overlays" — which
     is where a setting belongs and not where anyone looks for it. Press-and-hold is the gesture this
     app already uses for "options for this thing" (lists, recipes, items, categories). */
  const saf=app.querySelector("#shopAddFab");
  if(saf && plusOn()) wireShopPlus(saf);   // O, 27 December 2026: a hold on the round + is the quick choice; where it sits is in Advanced look
  else if(saf){ saf.oncontextmenu=e=>e.preventDefault();
    saf.onpointerdown=pressStart; saf.onpointerleave=pressCancel; saf.onpointercancel=pressCancel;
    saf.onpointerup=()=>{ pressCancel(); if(longFired){ fabMoveOpen=true; render(); } else openAdd(); }; }
  const rsa=app.querySelector("[data-reg-showall]"); if(rsa) rsa.onclick=()=>{   // v1.24 "Regulars" header — shown by default; tap to hide/show the categories
    collapse.regAll = (collapse.regAll===false); localStorage.setItem(LS.collapse, JSON.stringify(collapse)); render(); };
  regsWire(app); wireSortBar();
  /* v2.56 item 5: hold a Regular (the usual 450 ms buzz), then move the finger more than 8px — it drags within its category
     instead of opening its details; letting go renumbers the category's `pos` 0..n-1 (ts bumped so the order syncs).
     A hold with no movement still opens the details as before. touch-action and the touchmove block only apply once held,
     so the page scrolls normally otherwise. */
  const regPress=(b,shortFn,longIdFn)=>{ b.oncontextmenu=e=>e.preventDefault();   // v1.17 tap toggles, long-press edits
    let down=null, drag=null;
    b.onpointerdown=e=>{ e.preventDefault(); pressStart(); down={ x:e.clientX, y:e.clientY }; try{ b.setPointerCapture(e.pointerId); }catch(_){} };   // held from the start, so a mouse or trackpad that slips off the tile still drags
    b.onpointermove=e=>{ if(!down) return; const dx=e.clientX-down.x, dy=e.clientY-down.y;
      if(!drag){ if(!longFired || Math.hypot(dx,dy)<=8 || !b.dataset.regk) return; drag=regDragStart(b,e); if(!drag) return; }
      regDragMove(drag, e, dx, dy); };
    b.onpointerleave=()=>{ if(!drag) pressCancel(); };
    b.onpointercancel=()=>{ pressCancel(); down=null; if(drag){ const d=drag; drag=null; regDragEnd(d,false); } };
    b.addEventListener("touchmove", e=>{ if(down && longFired) e.preventDefault(); }, { passive:false });
    b.onpointerup=()=>{ pressCancel(); down=null;
      if(drag){ const d=drag; drag=null; regDragEnd(d,true); return; }
      if(longFired){ const id=longIdFn&&longIdFn(); if(id) editItemById(id); return; } shortFn(); }; };
  app.querySelectorAll("[data-reg-add]").forEach(b=>{ const p=b.dataset.regAdd.split("|"), cat=p.pop(), name=p.join("|"), note=b.dataset.regNote||"";   // v2.68: the note rides in data-reg-note
    /* v2.36 opened the add sheet and its Edit item panel on a tap here. v2.42 (the household): no need — a Regular already has
       its amount and details, so a tap adds it, as before v2.36; a long-press still opens its details */
    /* v2.65 (the household): a long-press opens the Regular's own editor WITHOUT putting it on the list — its Save keeps it a
       Regular only, as long as it is not on the list (v2.42 added it first, then edited the list item) */
    regPress(b, ()=>{ addFromRegular(name,cat,note); }, ()=>{ const en=regFind(name,cat,note)||{};
      quickEdit=null; editing={kind:"ba", name, cat, qty:en.qty||1, weight:en.weight||"", sub:en.sub||"", note:en.note||"", where:en.where||"", tags:regTags(en), origName:name, origCat:cat, origNote:en.note||""}; render(); return null; }); });
  { const so=app.querySelector("[data-reg-sortold]"); if(so) so.onclick=sortOldRegulars; }   // v2.96
  app.querySelectorAll("[data-reg-rm]").forEach(b=>{ const id=b.dataset.regRm;
    regPress(b, ()=>{ removeFromList(id); }, ()=>id); });   // v3.43 (the household: "remove the undo when an item is taken off the list: not useful" — the message jittered and its Undo made the page jump)
  const ot=app.querySelector("#optBtnTop"); if(ot) ot.onclick=()=>{ optOpen=true; listsOpen=false; render(); };
  app.querySelectorAll("[data-example]").forEach(b=>b.onclick=()=>{ addEntries(b.dataset.example, null); });
  lowWire();   // v4.08 the empty list's tiles
  wireQuickPanel();
  const ac=app.querySelector("#addCat"); if(ac) ac.onclick=addCategory;

  wireUserTiles();

  /* options sheet */
  wireOptions();

  /* lists sheet */
  wireListsSheet();


  wireEditSheet();
}
function wireEditSheet(){
  if(editing){
    const bg=app.querySelector("#sheetBg"); if(bg) bg.onclick=()=>{ editing=null; render(); };
    const sh=app.querySelector("#sheet"); if(sh) sh.onclick=e=>e.stopPropagation();
    if(editing.kind==="newcat"){
      const cn=app.querySelector("#catName"); if(cn) cn.oninput=e=>{ editing.label=e.target.value; autoIcon(); refreshStrip(); };
      wireIconEditor();
      const cc=app.querySelector("#newCreate"); if(cc) cc.onclick=createCategoryFromSheet;
      const cx=app.querySelector("#newCancel"); if(cx) cx.onclick=()=>{ editing=null; render(); };
    } else if(editing.kind==="cat"){
      const cn=app.querySelector("#catName"); if(cn) cn.oninput=e=>{ editing.label=e.target.value; autoIcon(); refreshStrip(); };
      wireIconEditor();
      const mu=app.querySelector("#moveUp"); if(mu) mu.onclick=()=>{ saveCatEditQuiet(); const cs=catList(); const i=cs.findIndex(c=>c.id===editing.id); moveCat(editing.id,i-1); };
      const md=app.querySelector("#moveDown"); if(md) md.onclick=()=>{ saveCatEditQuiet(); const cs=catList(); const i=cs.findIndex(c=>c.id===editing.id); moveCat(editing.id,i+1); };
      const asb=app.querySelector("#addSubBtn"); if(asb) asb.onclick=()=>{ saveCatEditQuiet(); addSub(editing.id); };
      app.querySelectorAll("[data-sublabel]").forEach(inp=>{ inp.onchange=()=>{ const c=catList().find(x=>x.id===editing.id); const s=c&&c.subs.find(z=>z.id===inp.dataset.sublabel); if(s){ s.label=(inp.value||"").trim()||s.label; save(); } }; });
      if(pendingSubFocus){ const ni=app.querySelector(`[data-sublabel="${pendingSubFocus}"]`); pendingSubFocus=null; if(ni){ ni.focus(); } }
      app.querySelectorAll("[data-subup]").forEach(b=>b.onclick=()=>{ saveCatEditQuiet(); moveSub(editing.id,b.dataset.subup,-1); });
      app.querySelectorAll("[data-subdown]").forEach(b=>b.onclick=()=>{ saveCatEditQuiet(); moveSub(editing.id,b.dataset.subdown,1); });
      app.querySelectorAll(".subdel").forEach(b=>b.onclick=()=>{ saveCatEditQuiet(); removeSub(editing.id, b.dataset.sub); });
      const cr=app.querySelector("#catRemove"); if(cr) cr.onclick=()=>removeCat(editing.id);
      const csv=app.querySelector("#catSave"); if(csv) csv.onclick=saveCatEdit;
    } else if(editing.kind==="bacat"){
      const cn=app.querySelector("#catName"); if(cn) cn.oninput=e=>{ editing.label=e.target.value; };
      wireIconEditor();
      const shown = catList().filter(c=> state.items.some(i=>catShown(i.cat)===c.id) || c.custom).length;
      const persistPos=()=>{ state.baMeta={label:editing.label||"Buy again", emoji:editing.img?"":(editing.emoji||"↩"), img:editing.img||"", pos:editing.pos}; save(); };
      const bu=app.querySelector("#baUp"); if(bu) bu.onclick=()=>{ editing.pos=Math.max(0,(Math.min(editing.pos|0,shown))-1); persistPos(); render(); };
      const bd=app.querySelector("#baDown"); if(bd) bd.onclick=()=>{ editing.pos=Math.min(shown,(Math.min(editing.pos|0,shown))+1); persistPos(); render(); };
      const bdel=app.querySelector("#baDeleteHist"); if(bdel) bdel.onclick=()=>{ const prev=snapState(); const now=Date.now(); state.baTomb=state.baTomb||{}; state.buyAgain.forEach(e=>{ state.baTomb[baKey(e)]=now; }); state.buyAgain=[]; editing=null; save(); render(); showUndo(prev,"Buy-again history cleared"); };
      const bsv=app.querySelector("#baCatSave"); if(bsv) bsv.onclick=()=>{ state.baMeta={label:(editing.label||"").trim()||"Buy again", emoji:editing.img?"":(editing.emoji||"↩"), img:editing.img||"", pos:editing.pos|0}; rememberList(listCode, state.name); editing=null; save(); render(); };
    } else {
      const en=app.querySelector("#editName"); if(en) en.oninput=e=>editing.name=e.target.value;
      /* v1.62 item 5: the same in-sheet weight control the add panel uses. Scoped to #sheet rather
         than the document: the add sheet is mounted outside `app` and uses the same attribute names,
         so an unscoped query here could rebind its buttons to `editing`. */
      document.querySelectorAll("#sheet [data-w-open]").forEach(b=>{ b.onpointerdown=e=>e.preventDefault();
        b.onclick=()=>{ wOpen = (wOpen==="edit") ? null : "edit"; if(wOpen) editCatOpen=editWhereOpen=false; renderSheet();   // v2.83: one list open at a time
          /* v1.64 item 1: bring the newly-opened grid into view — same reason as the add panel. */
          edShowEnd(document.querySelector("#sheet"), "unit"); }; });
      document.querySelectorAll("#sheet [data-w-set]").forEach(b=>tapNoScroll(b, ()=>{
        const w=b.dataset.wSet.split("|")[1]||""; editing.weight=w; renderSheet(); }));   // v2.77: the list stays open
      document.querySelectorAll("#sheet [data-wstep]").forEach(b=>tapNoScroll(b, ()=>{   // v2.76: the counters keep the Unit row open
        const p=b.dataset.wstep.split("|"); editing.weight=wStep(editing.weight,p[1],+p[2]); renderSheet(); }));
      const qm=app.querySelector("#qMinus"); if(qm) qm.onclick=()=>{ editing.qty=Math.max(1,(editing.qty||1)-1); renderSheet(); };
      const qp=app.querySelector("#qPlus"); if(qp) qp.onclick=()=>{ editing.qty=(editing.qty||1)+1; renderSheet(); };
      app.querySelectorAll("[data-ec]").forEach(b=>b.onclick=()=>{ editing.cat=b.dataset.ec; editing.sub=null; renderSheet(); });
      app.querySelectorAll("[data-es]").forEach(b=>b.onclick=()=>{ editing.sub=b.dataset.es||null; renderSheet(); });
      app.querySelectorAll("[data-flag]").forEach(b=>b.onclick=()=>{ const k=b.dataset.flag; const t=Array.isArray(editing.tags)?editing.tags.slice():[]; const i=t.indexOf(k); if(i<0)t.push(k); else t.splice(i,1); editing.tags=t;
      /* v1.62 item 2: "get this now" and "only if you happen to pass it" are opposite instructions —
         an item cannot be both. Selecting one clears the other rather than refusing the tap, so the
         control never feels stuck. */
      if(k==="urgent") editing.tags = editing.tags.filter(t=>t!=="convenient");
      else if(k==="convenient") editing.tags = editing.tags.filter(t=>t!=="urgent");
      /* v1.58 item 1: Urgent and the old ★ were two controls for one idea. The chip is now the only
         one, and it keeps `starred` in step so the existing "urgent floats to the top" sort and any
         item saved by an older build both keep working. */
      editing.starred = (editing.tags||[]).includes("urgent");
      renderSheet(); });
      { const efh=app.querySelector("#efHead"); if(efh) efh.onclick=()=>{ const f=feedDraft(); f.open=!f.open; renderSheet(); };   // v3.19
        app.querySelectorAll("[data-feed-search]").forEach(b=>b.onclick=()=>feedSearch(b.dataset.feedSearch));
        app.querySelectorAll("[data-feed-pick]").forEach(b=>b.onclick=()=>{ const [c,k]=b.dataset.feedPick.split("|"); feedPick(c, k); }); }
      const emo=app.querySelector("#edMore"); if(emo) emo.onclick=()=>{ editMoreOpen=!editMoreOpen; if(!editMoreOpen && lkLay("edit","rows")!=="v"){ editWhereOpen=false; } renderSheet(); };   // v3.10 (U5) · v3.36: in Variable rows Where to buy is not under More
      const ech=app.querySelector("#ecHead"); if(ech) ech.onclick=()=>{ editCatOpen=!editCatOpen; if(editCatOpen){ wOpen=null; editWhereOpen=false; } renderSheet(); edShowEnd(document.querySelector("#sheet"), "cat"); };
      const ewh=app.querySelector("#ewHead"); if(ewh) ewh.onclick=()=>{ editWhereOpen=!editWhereOpen; if(editWhereOpen){ wOpen=null; editCatOpen=false; } renderSheet(); edShowEnd(document.querySelector("#sheet"), "where"); };   // v2.22 R17
      /* v2.35: shops toggle on and off — several can be ticked; Anywhere clears them */
      app.querySelectorAll("[data-ew]").forEach(b=>b.onclick=()=>{ const id=b.dataset.ew; if(!id){ editing.where=""; renderSheet(); return; }
        editing.where=whereToggle(whereIds(editing), id).join(","); renderSheet(); });
      /* v2.70: a chosen tile is removed by a tap; typed text becomes tiles at a comma, Enter or leaving the field */
      const enChip=b=>{ b.onpointerdown=e=>e.preventDefault(); b.onclick=e=>{ if(b._noClick){ b._noClick=false; return; }
          if(b.closest(".ednotechips") && e.target.closest(".ednotex")){ noteSgHide(b, editing.name); return; }   // v2.89: the × hides the suggestion
          editing.note=noteChipTap(b); }; if(!b._w3){ b._w3=1; noteChipDrag(b, n=>{ editing.note=n; }, ()=>editing ? editing.name : ""); } };   // v3.00: addEventListener — once per node (renderSheet keeps the focused chain)   // v2.65: no re-render — the field keeps focus
      const enote=app.querySelector("#editNote"); if(enote){
        enote.oninput=()=>{ editing.note = enote.value.indexOf(",")>=0 ? noteCommit(enote, enChip, true) : noteFromWrap(enote.closest(".ednotewrap")); };   // v2.22 R16 · v2.68: selected chips + the free text
        enote.onkeydown=e=>{ if(e.key===","||e.key==="Enter"){ e.preventDefault(); editing.note=noteCommit(enote, enChip); } };
        enote.onblur=()=>{ if(enote.isConnected) editing.note=noteCommit(enote, enChip); }; }
      app.querySelectorAll("[data-en-chip]").forEach(enChip);
      const eac=app.querySelector("#ecAddCat"); if(eac) eac.onclick=()=>{ const nm=prompt(t("New category name:"),""); if(nm&&nm.trim()){ const id=makeCategory(nm); if(id){ editing.cat=id; editing.sub=null; render(); } } };   // v3.00: render(), not renderSheet() — a new category shows on the page behind
      const eas=app.querySelector("#esAddSub"); if(eas) eas.onclick=()=>{ if(!editing.cat){ showToast("Pick a category first"); return; } const nm=prompt(t("New subcategory name:"),""); if(nm&&nm.trim()){ const id=makeSub(editing.cat,nm); if(id){ editing.sub=id; renderSheet(); } } };   // v3.00: a new empty sub is not shown behind the sheet
      const del=app.querySelector("#delBtn"); if(del) del.onclick=()=> editing.kind==="item" ? deleteItemEditing() : removeBAfromSheet();
      const sv=app.querySelector("#saveBtn"); if(sv) sv.onclick=()=> saveEverywhere();   // v2.65: one Save — the list and the Regulars
      const ean=app.querySelector("#edAnother"); if(ean) ean.onclick=()=> editAnother();   // v2.90: Save, then a new item of the same name
      photoWire(app);   // v2.96 PHOTOS hook
      noteFitAll(app);   // v3.36
    }
  }
}

/* Three linear pages: Plan (0) ▸ Shop (1) ▸ Settings (2). Plan is its own view as of v1.82; Shop is
   view="detail" with shopMode. The Lists page went in v1.87 — the list switcher behind the title does
   everything it did. A horizontal swipe drags the live page with the finger before committing (see
   transitionTo for the animation). */
function curPageIdx(){ return optOpen ? 2 : (view==="plan" ? 0 : 1); }
function applyPage(idx){
  catEntry=null; quickEdit=null;
  if(idx===2){ optOpen=true; return; }
  optOpen=false;
  if(idx===0){ view="plan"; } else { view="detail"; shopMode=true; }
}
let _pageAnim=false;
/* v1.75 item 3: which way a page arrives, and how fast. Auto is what the app has always done — the
   pages sit in a row (Lists · Shop · Settings) and a new one slides in from the side it lives on, so
   the movement says where you went. A fixed direction is the same motion every time regardless, which
   is what someone who just wants one consistent animation is asking for. Instant is a real answer to
   "speed" and the honest way to turn the movement off. */
const TRANS_SPD  = { instant:0, fast:220, normal:378, slow:560, slower:800 };
const transDir = "auto";   // v3.49: the direction is automatic (the household's choice); an old ml_transdir is ignored
let transSpd = (localStorage.getItem("ml_transspd") in TRANS_SPD) ? localStorage.getItem("ml_transspd") : "normal";
function setTransSpd(v){ transSpd=v; setLS("ml_transspd",v); render(); }
/* v1.75 item 2: where you were on each page, so leaving one and coming back does not throw the
   position away. Settings is the page it matters on — it is long, and the thing you were adjusting is
   halfway down it — but a page you scrolled is a page you scrolled, so all three are remembered.
   Restored after the render AND again on the next frame: the new page's content does not have its
   full height until it has been laid out, so a single scrollTo before that lands short. */
const _pageY={}; let _setKept=false;   // _setKept: Settings was left for another page, and opens again where it was (openSettings)
/* v1.14/1.18 single-layer transition: render the new page, then slide/fade the incoming .wrap in
   from the correct side. No cloned "ghost" layer, so the old and new screens can never be on
   screen at the same time. As of v1.18 the fixed header (.topfix) lives OUTSIDE .wrap (so an
   ancestor transform can never unpin it on iOS Safari); only the scrolling content (.wrap) slides,
   the header and bottom nav stay put — native-tab style. */
function transitionTo(idx){
  if(idx<0 || idx>2 || _pageAnim) return;
  const from=curPageIdx();
  if(idx===from){ render(); return; }
  const at = i => i===2 ? 9 : tabOrder().indexOf(i===1 ? "shop" : planView==="recipes" ? "recipes" : "week"), dir = at(idx)>at(from) ? 1 : -1;                                  // 1 → new page enters from the right (it lies to the right)
  applyPage(idx);
  _pageY[from]=window.scrollY||window.pageYOffset||0; if(from===2) _setKept=true;
  window.scrollTo(0,0);
  render();
  const backY=_pageY[idx]||0;
  if(backY>0){ window.scrollTo(0,backY); requestAnimationFrame(()=>window.scrollTo(0,backY)); }
  const ms = TRANS_SPD[transSpd];
  if(!ms || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const nw=app.querySelector(".wrap"); if(!nw) return;
  /* the page ENTERS from the named edge: "Left" means it comes in from the left, so it starts at
     -100% and travels to 0. Auto keeps the page order deciding, which is the shipped behaviour. */
  const from100 = transDir==="left" ? "translateX(-100%)" : transDir==="right" ? "translateX(100%)"
                : transDir==="up"   ? "translateY(-100%)" : transDir==="down"  ? "translateY(100%)"
                : "translateX(" + (dir>0?100:-100) + "%)";
  const to0 = from100.indexOf("translateY")===0 ? "translateY(0)" : "translateX(0)";
  _pageAnim=true;
  nw.style.willChange="transform";
  const a=nw.animate([{transform:from100,opacity:.35},{transform:to0,opacity:1}],
    {duration:ms, easing:"cubic-bezier(.32,.72,.30,1)"});
  const fin=()=>{ _pageAnim=false; if(nw.isConnected) nw.style.willChange=""; };
  a.onfinish=fin; a.oncancel=fin; setTimeout(fin, ms+130);          // safety net if WAAPI events don't fire
}
/* v2.60: the one door for items arriving from outside the app — Siri through an iPhone Shortcut (?add=), Android's share
   sheet (?text=), and later the store apps' App Intents / Assistant / share intents (platform.js onOutsideText). Only
   platform.js knows how the text arrives. A text seen in the last 2 minutes is ignored (Siri sometimes opens a link twice);
   with no name yet it waits in sessionStorage until join() sets one. ml_lastoutside and ml_siriSmart are in BOTH exclusions. */
function siriSmartOn(){ try{ return localStorage.getItem("ml_siriSmart")==="1"; }catch(e){ return false; } }
function setSiriSmart(on){ try{ localStorage.setItem("ml_siriSmart", on?"1":"0"); }catch(e){} render(); }
function addFromOutside(text, source){
  text = String(text||"").trim().slice(0, 1000); if(!text) return;
  if(!me){ try{ sessionStorage.setItem("ml_pendingoutside", JSON.stringify({ text, source })); }catch(e){} return; }
  const h = text.toLowerCase();
  try{ const last = JSON.parse(localStorage.getItem("ml_lastoutside")||"null");
    if(last && last.h===h && Date.now()-(+last.t||0) < 120000) return;
    localStorage.setItem("ml_lastoutside", JSON.stringify({ h, t:Date.now() })); }catch(e){}
  if(source==="shortcut") text = text.replace(/\s+(and|et|then|puis)\s+/gi, ", ");
  if(siriSmartOn() && smartOn()){ smartAddText(text); return; }
  const before = addStaged.slice(); addStaged = []; const prev = snapState();   // v3.17
  stageAdds(()=>addEntries(text, null));
  const ids = addStaged.slice(); addStaged = before;
  const n = ids.length; if(!n){ render(); return; }
  showUndo(prev, source==="shortcut" ? (getLists().length>1 ? tf("Added {n} to {list}", { n, list: state.name||"Groceries" }) : tf("Added {n} from Siri", { n })) : tf("Added {n} from a share", { n }));   // v3.17: through the undo log
}
var siriOpen=false;   // v2.60 the "Add with Siri" sheet. var: render reads it at boot
var noListOpen=false;   // v2.62 a shortcut's words reached a browser that knows no list. var: render reads it at boot
function noListSheetHTML(){
  return `<div class="sheet-bg" id="noListBg"><div class="sheet" id="noListSheet" role="dialog" aria-labelledby="noListT">
    <div class="disp" id="noListT" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Which list?")}</div>
    <div class="michint">${t("This browser doesn't know your lists yet, so nothing was added. Open your list here once with its share link, or open the shortcut's link in the home-screen app.")}</div>
    <button id="noListOk" class="optaction" style="margin-top:12px">${t("OK")}</button>
  </div></div>`; }
/* v3.66 (O's ask): a recipe from TikTok's Share button. iOS never lists a web app in the share sheet, so an iPhone Shortcut does it:
   it opens this list's own link with the shared address in ?import=. "Open URLs" opens Safari, whose storage is apart from the Home
   Screen app's — which is why the link names the list and its key: Safari then writes to the same synced list. */
var shareInOpen=false;   // var: render reads it at boot
function shareInLink(){ return siriListLink().replace(/&add=$/, "&import="); }
function shareInSheetHTML(){ const ap=isAppleMobile();
  const steps=[t("Copy the link above."), t("In the Shortcuts app, tap +, name the shortcut “Market List recipe”."),
    t("Open its details (ⓘ) and turn on Show in Share Sheet."), t("Add the action “URL Encode”. Its input should be Shortcut Input."),
    t("Add the action “Open URLs”. Paste the link, then at its very end choose “URL Encoded Text”."),
    t("In TikTok: Share, then More, then Market List recipe.")];
  return `<div class="sheet-bg" id="shareInBg"><div class="sheet" id="shareInSheet" role="dialog" aria-labelledby="shareInT">
    <div class="disp" id="shareInT" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Share a recipe to Market List")}</div>
    ${!ap && /Android/i.test(navigator.userAgent||"") ? `<div class="michint">${t("On Android, share the video or page and pick Market List. There is nothing to set up.")}</div>` : `
    <div class="michint">${tf("Set this up once on your iPhone. The recipe then opens in Safari, and what you save there goes to {list}, so you see it in the app too.", { list:esc(state.name||"Groceries") })}</div>
    <input id="shareInLink" readonly value="${esc(shareInLink())}" aria-label="${t("Link")}" style="width:100%;margin-top:12px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--muted2);background:transparent;color:var(--text);font-size:13px;box-sizing:border-box">
    <button id="shareInCopy" class="storechip" style="margin-top:8px">${t("Copy link")}</button>
    <ol class="michelp">${steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
    <div class="michint">${t("You can also share a recipe's words: select them in Notes, Safari or a screenshot, tap Share, then Market List recipe.")}</div>
    <div class="michint">${t("The first time, Safari asks for your name. The link opens this list to anyone who has it, so keep the shortcut to yourself.")} ${t("Use it once within 7 days: after that, a Safari that hasn't opened this list yet can't.")}</div>`}
  </div></div>`; }
function siriLink(){ return location.origin+"/?add="; }   // v2.62: one link for every list — the phone picks the list
function siriListLink(){ let k=""; try{ k=localStorage.getItem("ml_jk_"+listCode)||""; }catch(e){}
  return location.origin+"/?list="+encodeURIComponent(listCode)+(k?("&k="+encodeURIComponent(k)):"")+"&add="; }
function siriSheetHTML(){
  const steps=[t("Open the Shortcuts app and tap +."), t("Add the action “Dictate Text”."),
    t("Add the action “URL”, paste the link, then tap at the very end and choose “Dictated Text”."),
    t("Add the action “Open URLs”."), t("Name the shortcut “Market List”. Now say “Hey Siri, Market List”.")];
  const on=siriSmartOn();
  return `<div class="sheet-bg" id="siriBg"><div class="sheet" id="siriSheet" role="dialog" aria-labelledby="siriT">
    <div class="disp" id="siriT" style="font-weight:800;font-size:17px;margin-bottom:6px">${t("Add with Siri")}</div>
    <div class="michint">${t("Say “Hey Siri, Market List” and what you need. It lands on the list you used last — or say a list's name first: “Hardware, nails and glue”. Siri turns your voice into text on your iPhone; only the words reach the app.")}</div>
    <div class="optlabel" style="margin-top:12px">${t("One link for all your lists")}</div>
    <input id="siriLink" readonly value="${esc(siriLink())}" style="width:100%;margin-top:12px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--muted2);background:transparent;color:var(--text);font-size:13px">
    <button id="siriCopy" class="storechip" style="margin-top:8px">${t("Copy link")}</button>
    <ol class="michelp">${steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
    <div class="michint">${t("If the shortcut opens Safari instead of the app, Safari doesn't know your lists. Use this list's own link instead:")}</div>
    <input id="siriListLink" readonly value="${esc(siriListLink())}" style="width:100%;margin-top:8px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--muted2);background:transparent;color:var(--text);font-size:13px">
    <button id="siriCopyList" class="storechip" style="margin-top:8px">${t("Copy this list's link")}</button>
    <div class="michint">${t("Use it once within 7 days: after that, a Safari that hasn't opened this list yet can't.")}</div>
    <div class="optrow" style="margin-top:12px"><span class="optlabel">${t("Voice adds go through Smart add")}</span><span class="optctrl"><div class="seg"><button data-siri-smart="1" class="${on?'on':''}">${t("On")}</button><button data-siri-smart="0" class="${!on?'on':''}">${t("Off")}</button></div></span></div>
    <div class="michint">${t("On: Smart add tidies what you said into separate items, and the words are sent to the AI. Off: nothing leaves your phone except the items saved to your list.")}</div>
  </div></div>`; }
function wireSiri(){
  const ob=app.querySelector("#optSiri"); if(ob) ob.onclick=()=>{ siriOpen=true; linkReady(listCode); render(); };
  const os=app.querySelector("#optShareIn"); if(os) os.onclick=()=>{ shareInOpen=true; linkReady(listCode); render(); };
  const sb=app.querySelector("#shareInBg"); if(sb) sb.onclick=e=>{ if(e.target===sb){ shareInOpen=false; render(); } };
  const sc=app.querySelector("#shareInCopy"); if(sc) sc.onclick=()=>{ const u=shareInLink();
    if(hasClipboard()){ copyText(u); showToast("Link copied"); } else { const i=app.querySelector("#shareInLink"); if(i){ i.focus(); i.select(); } } };
  const bg=app.querySelector("#siriBg"); if(bg) bg.onclick=e=>{ if(e.target===bg){ siriOpen=false; render(); } };
  const cp=app.querySelector("#siriCopy"); if(cp) cp.onclick=()=>{ const u=siriLink();
    if(hasClipboard()){ copyText(u); showToast("Link copied"); } else { const i=app.querySelector("#siriLink"); if(i){ i.focus(); i.select(); } } };
  const cl=app.querySelector("#siriCopyList"); if(cl) cl.onclick=()=>{ const u=siriListLink();
    if(hasClipboard()){ copyText(u); showToast("Link copied"); } else { const i=app.querySelector("#siriListLink"); if(i){ i.focus(); i.select(); } } };
  const nb=app.querySelector("#noListBg"); if(nb) nb.onclick=e=>{ if(e.target===nb){ noListOpen=false; render(); } };
  const nk=app.querySelector("#noListOk"); if(nk) nk.onclick=()=>{ noListOpen=false; render(); };
  app.querySelectorAll("[data-siri-smart]").forEach(b=>b.onclick=()=>{ const want=b.dataset.siriSmart==="1"; if(siriSmartOn()!==want) setSiriSmart(want); });
}
function takePendingOutside(){ let o=null; try{ o=JSON.parse(sessionStorage.getItem("ml_pendingoutside")||"null"); sessionStorage.removeItem("ml_pendingoutside"); }catch(e){}
  if(o && o.text) addFromOutside(o.text, o.source); }
function gotoPage(idx){ closeFan(); closePhotoAsk(); transitionTo(idx); }
/* v4.11 (O: "If I go back to shop or plan, I want to be able to go back to setting to the same place"): the gear, or a tile of your own, opens Settings where it was
   left: the page, its area, the rows that are open, the search, and how far down (_pageY). Memory only: the app opened again starts on the first screen, where the
   styles are, and so does Settings after anything that closed it another way (a new list, another person). ‹ goes up a page, and from the first screen back to
   the page the gear was on. */
function openSettings(){ const i=curPageIdx(); if(i!==2 && !_pageAnim){ settingsFrom=i; chipMenu=""; if(!_setKept){ setLook=false; optPg=""; optQuery=""; optFolds.clear(); _pageY[2]=0; } _setKept=false; } gotoPage(2); }
// v1.20 swipe-between-pages is disabled — navigation is via the bottom nav only (the transition
// still animates, sliding in the logical direction based on the pages' relative positions).
let _swipe=null, _drag=null;

window.addEventListener("resize", syncZoomHeight);
/* v2.10: the web font arriving changes every tile's height and the page's — measure again once it has */
if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>{ try{ syncZoomHeight(); }catch(e){} });
render();
cardPhotosLoad();   // v3.16: the card photos, from IndexedDB (and the inline ones moved there)
{ const m = myStyleGet(); if(m.pend){ m.pend = 0; m.h = lookSig(); myStyleSet(m); } }   // v3.74: the fingerprint of the style just put on, taken before anything can be changed. lookAllCheck took it only once Settings was closed, so a change made at once on Look was taken for the style
_booted=true; if(_pendingFinish){ const n=_pendingFinish; _pendingFinish=null; autoFinishAt(n); }   // v2.10
{ const o = takeOutsideText(); if(o){ params.delete("add"); if(o.source==="share"){ params.delete("text"); params.delete("title"); }
    if(_outsideNoList && o.source==="shortcut"){ try{ sessionStorage.removeItem("ml_pendingoutside"); }catch(e){} if(me){ noListOpen=true; render(); } }   // v2.62: a browser that knows no list — nothing added, and nothing kept for later
    else addFromOutside((_bootOutside && o.source==="shortcut" && o.text===_bootOutside.from.slice(0,1000).trim()) ? _bootOutside.text : o.text, o.source); } }   // v2.60 Siri (?add=) or a shared text (?text=) — first, and out of the app's own copy of the address too, so the recipe importer's rewrite below can never put it back
try{ localStorage.removeItem("ml_rectry"); }catch(e){}   // left by the recording test (v3.85 to v3.93)
{ const k=params.get("keep")||""; if(/^[a-z0-9]{24,40}$/.test(k)){ params.delete("keep"); shareArrive(k); } else keepSoon(0); }   // v4.11: from the page of something shared (s.html)
takeSharedRecipe();   // v1.90 a page shared in from the phone's share sheet
onOutsideText(addFromOutside);
