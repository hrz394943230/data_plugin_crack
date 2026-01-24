async function scrapeTaobaoMessage() {
	const appInfo = await chrome.runtime.sendMessage({
		action: "getAppInfo",
	});
	console.log("开始扫描聊天记录", appInfo);
	// const iframeContainer = document.querySelector(
	// 	'iframe[src*="market.m.taobao"]',
	// );
	// const targetIframe = iframeContainer
	// 	? iframeContainer.contentDocument || iframeContainer.contentWindow.document
	// 	: null;
	// console.log("targetIframe", targetIframe);
	// if (!targetIframe) {
	// 	console.log("未找到聊天记录页面，请确认当前页面是否正确");
	// 	return;
	// }
	const rangeDate = getPastTimeRange("day", appInfo.tbPastDay, true);
	console.log("当前查询时间:", rangeDate.startStr, "——", rangeDate.endStr);
	const searchDateInputEle = getTargetElement(
		document,
		".next-range-picker-trigger",
	).querySelectorAll("input");
	// 开始时间
	simulateReactInput(searchDateInputEle[0], rangeDate.startStr);
	// 结束时间
	simulateReactInput(searchDateInputEle[1], rangeDate.endStr);
	const list = [];
	const assistants = appInfo.tbAssistants.split(",") || [];
	const accountInputEle = getTargetElement(
		document,
		"span.employeesAccount input",
	);
	const searchBtn = getTargetElement(document, ".next-btn"); // 查询按钮
	for (let i = 0; i < assistants.length; i++) {
		// await changeInputValue(accountInputEle, "小彩");
		console.log("当前查询客服账号:", assistants[i]);
		simulateReactInput(accountInputEle, assistants[i]);
		await new Promise((resolve) => setTimeout(resolve, 1000));
		if (searchBtn) {
			console.log("点击查询按钮", searchBtn);
			// searchBtn.addEventListener("click", async (e) => {
			// 	e.preventDefault(); // 缺少这行会导致页面刷新，input值被重置
			// 	// e.stopPropagation(); // 用的响应式框架，冒泡触发点击事件，但是会充值账号，时间value
			// });
			searchBtn.click();
		}
		const tempObj = await loopAssistant(appInfo.tbCustomerNum, assistants[i]);
		console.log("tempObj", tempObj);
		for (let i in tempObj) {
			list.push(...tempObj[i]);
		}
	}
	console.log("聊天记录结果", list);
	return {
		list,
	};
}

async function loopAssistant(maxNum, assistant) {
	await waitForRenderComplete2(document, ".message-list-right"); // Wait for page to load
	let messageListContainer = document.querySelector(".message-list"); // 消息列表容器
	if (!messageListContainer) {
		console.log("未找到聊天记录页面元素，请确认当前页面是否正确");
		return;
	}
	// 其顾客列表
	await waitForRenderComplete2(messageListContainer, ".results-list");
	const tempData = await scrapeAssistantMessages(
		messageListContainer,
		maxNum,
		assistant,
	);
	await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait for page to load
	console.log(`客服${assistant}数据抓取完成`);
	console.log(tempData);
	return tempData;
}

async function scrapeAssistantMessages(
	messageListContainer,
	maxNum = 0,
	assistant,
) {
	console.log("开始抓取聊天数据");
	const customList = messageListContainer.querySelectorAll(".results-list");
	const tempData = {};
	if (maxNum) {
		maxNum = Math.min(maxNum, customList.length);
	} else {
		maxNum = customList.length;
	}
	for (let i = 0; i < maxNum; i++) {
		const currentCustom = customList[i];
		if (!currentCustom) {
			continue;
		}
		const messageListRight = document.querySelector(".message-list-right");
		if (!currentCustom.classList?.contains("results-list-active")) {
			currentCustom.click();
			currentCustom.scrollIntoView({ behavior: "smooth", block: "center" });
		}
		const customer = currentCustom.innerText.trim();
		console.log(`准备抓取 ${customer} 客户数据:`);
		messageListRight.scrollTo(0, 0, "smooth");
		console.log(`重制聊天容器滑动条:`);
		await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait for page to load
		const existData = await waitForRenderComplete2(
			document,
			'div[class*="_chatWrap_"]',
		);
		if (!existData) {
			console.log(`未捕获到聊天数据:`);
			return [];
		}
		console.log(`准备滚动加载:`);
		await loadAllMessage(messageListRight);
		console.log("滚动加载完成，开始抓取数据");
		await new Promise((resolve) => setTimeout(resolve, 1000));
		const messageNodes = messageListRight.childNodes;
		const messages = [];
		for (let j = 0; j < messageNodes.length; j++) {
			const msgNode = messageNodes[j];
			if (!msgNode.querySelector('div[class*="_chatWrap_"]')) continue; // Skip non-element nodes
			const date = getTargetElementText(msgNode, 'div[class*="_groupTime_"]');
			const groupMessageList = msgNode.querySelectorAll(
				'div[class*="_chatWrap_"]',
			);
			Array.from(groupMessageList).forEach((messageItem, index) => {
				const itemInfo = getMessageContent(messageItem);
				messages.push({
					...itemInfo,
					date,
					customer,
					assistant,
					sendRole: assistant == itemInfo.sender ? "assistant" : "customer",
				});
			});
		}
		console.log(`抓取到 ${customer} 客户 ${messages.length} 条聊天记录`);
		tempData[customer] = messages;
	}
	return tempData;
}

async function changeInputValue(target, value = "") {
	if (!target) {
		return false;
	}
	target.click();
	await new Promise((resolve) => setTimeout(resolve, 0));
	// if (target.hasAttribute("value")) {
	// 	target.value = value;
	// } else {
	// 	target.setAttribute("value", value);
	// }
	target.dispatchEvent(
		new CompositionEvent("compositionupdate", {
			data: value,
		}),
	);
	setTimeout(() => {
		target.blur();
	}, 1000);
}

// React 需要触发合成事件
function simulateReactInput(inputElement, value) {
	if (!inputElement) {
		return;
	}
	// 获取React事件处理器
	const reactProps = Object.keys(inputElement).find(
		(key) =>
			key.startsWith("__reactProps") || key.startsWith("__reactEventHandlers"),
	);
	if (reactProps && inputElement[reactProps]) {
		const props = inputElement[reactProps];

		// 设置值
		inputElement.value = value;

		// 触发React的onChange事件
		if (props.onChange) {
			const nativeEvent = new Event("input", { bubbles: true });
			Object.defineProperty(nativeEvent, "target", {
				value: inputElement,
				writable: false,
			});

			// React的合成事件
			props.onChange({
				target: inputElement,
				currentTarget: inputElement,
				type: "change",
				nativeEvent: nativeEvent,
				persist: () => {},
			});
		}

		// 触发onInput事件
		if (props.onInput) {
			props.onInput({
				target: inputElement,
				currentTarget: inputElement,
				type: "input",
			});
		}
	} else {
		// 普通DOM方法
		inputElement.value = value;
		inputElement.dispatchEvent(new Event("input", { bubbles: true }));
		inputElement.dispatchEvent(new Event("change", { bubbles: true }));
	}
}

async function loadAllMessage(node, maxTime = 5) {
	return new Promise((resolve) => {
		console.log("尝试滚动加载");
		let lastScrollTop = 0;
		let scrollCount = 0;
		const accumulateHeight = node.clientHeight || node.offsetHeight;
		const interval = setInterval(() => {
			console.log(`第 ${scrollCount} 次判断`);
			if (scrollCount >= maxTime || node.scrollHeight == accumulateHeight) {
				clearInterval(interval);
				resolve();
			} else if (
				node.scrollTop &&
				Math.abs(node.scrollTop - lastScrollTop) < 10
			) {
				scrollCount++;
				return;
			}
			console.log("当前滚动位置:", node.scrollTop);
			lastScrollTop = node.scrollTop;
			// node.scrollTo(0, node.scrollHeight - 10 * Math.random(), "smooth");
			node.scrollTo(
				0,
				node.scrollTop + accumulateHeight - 10 * Math.random(),
				"smooth",
			);
			scrollCount++;
			maxTime++;
		}, 2000);
	});
}

function getMessageContent(node) {
	const time = getTargetElementText(node, '[class*="_chatTime_"]');
	const sender = getTargetElementText(node, '[class*="_chatName_"]');
	const text = getTargetElementText(node, '[class*="_chatTextLeft_"]');
	const image =
		getTargetElement(node, '[class*="_chartTextContent_"]')
			?.querySelector("img")
			?.getAttribute("src") || null;
	return { time, sender, text, image };
}
