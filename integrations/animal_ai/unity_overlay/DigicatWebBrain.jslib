mergeInto(LibraryManager.library, {
  DigicatGetAction: function (jsonPtr) {
    if (!window.DIGICATWebBrain || typeof window.DIGICATWebBrain.getAction !== "function") {
      return 0;
    }
    try {
      var json = UTF8ToString(jsonPtr);
      var packed = window.DIGICATWebBrain.getAction(json);
      return Number.isInteger(packed) ? packed + 1 : 0;
    } catch (error) {
      console.error("DIGI-CAT WebGL bridge error:", error);
      return 0;
    }
  }
});
